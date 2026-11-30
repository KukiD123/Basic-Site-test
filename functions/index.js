const functions = require("firebase-functions/v2");
const admin = require("firebase-admin");
const fetch = require("node-fetch");
const cheerio = require("cheerio");

admin.initializeApp();
const db = admin.firestore();

const TIMEOUT_MS = 8000;
const MAX_HTML_BYTES = 500000;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function extractFirstUrl(text) {
  if (!text) return null;
  const match = text.match(
    /(\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?\])]|\bwww\.[^\s<>"']+[^\s<>"'.,;:!?\])])/i
  );
  if (!match) return null;
  let url = match[1];
  if (/^www\./i.test(url)) url = `https://${url}`;
  try {
    new URL(url);
    return url;
  } catch {
    return null;
  }
}

function getYouTubeVideoId(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") {
      return u.pathname.slice(1).split("/")[0];
    }
    if (u.hostname.includes("youtube.com")) {
      if (u.pathname === "/watch") {
        return u.searchParams.get("v");
      }
      if (u.pathname.startsWith("/embed/") || u.pathname.startsWith("/v/")) {
        return u.pathname.split("/")[2];
      }
      if (u.pathname.startsWith("/shorts/")) {
        return u.pathname.split("/")[2];
      }
    }
  } catch {}
  return null;
}

function getYouTubePreview(url, videoId) {
  return {
    url,
    image: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    icon: "https://www.youtube.com/favicon.ico",
    title: "YouTube video",
  };
}

async function fetchPreview(url) {
  try {
    const res = await fetchWithTimeout(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; TasksLinkPreview/1.0; +https://github.com)",
        Accept: "text/html,application/xhtml+xml,*/*",
      },
    });

    if (!res.ok) {
      return { url, icon: getFaviconUrl(url) };
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) {
      return { url, icon: getFaviconUrl(url) };
    }

    const buffer = await res.buffer();
    const html = buffer.slice(0, MAX_HTML_BYTES).toString("utf-8");
    const $ = cheerio.load(html);

    const ogImage =
      $('meta[property="og:image"]').attr("content") ||
      $('meta[name="og:image"]').attr("content");
    const ogTitle =
      $('meta[property="og:title"]').attr("content") ||
      $('meta[name="og:title"]').attr("content") ||
      $("title").text();
    const ogDescription =
      $('meta[property="og:description"]').attr("content") ||
      $('meta[name="description"]').attr("content");

    const preview = {
      url,
      icon: getFaviconUrl(url),
    };

    if (ogImage) {
      preview.image = resolveUrl(url, ogImage);
    }
    if (ogTitle) {
      preview.title = ogTitle.substring(0, 200);
    }
    if (ogDescription) {
      preview.description = ogDescription.substring(0, 500);
    }

    return preview;
  } catch (err) {
    console.error("fetchPreview error:", err.message);
    return { url, icon: getFaviconUrl(url) };
  }
}

function getFaviconUrl(url) {
  try {
    const u = new URL(url);
    return `${u.origin}/favicon.ico`;
  } catch {
    return null;
  }
}

function resolveUrl(base, relative) {
  try {
    return new URL(relative, base).href;
  } catch {
    return relative;
  }
}

exports.linkPreview = functions.https.onCall(
  { cors: true, region: "us-central1" },
  async (request) => {
    const { taskId, text } = request.data || {};

    if (!taskId || !text) {
      throw new functions.https.HttpsError(
        "invalid-argument",
        "taskId and text are required"
      );
    }

    const url = extractFirstUrl(text);
    if (!url) {
      return { taskId, linkPreview: null };
    }

    const youtubeId = getYouTubeVideoId(url);
    const preview = youtubeId
      ? getYouTubePreview(url, youtubeId)
      : await fetchPreview(url);

    await db.collection("lines").doc(taskId).update({
      linkPreview: preview,
    });

    return { taskId, linkPreview: preview };
  }
);
