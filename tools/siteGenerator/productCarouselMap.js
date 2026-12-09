/**
 * Maps product catalog rows (IMAGE1–IMAGE10, VIDEO1, VIDEO2) ↔ carousel editor items.
 * Product pages place VIDEO1, then VIDEO2, immediately after the first image.
 */
(function () {
  function getYoutubeParser() {
    return window.generateProductBody?.parseYoutubeVideoId || null;
  }

  function normalizeImageItem(url) {
    return {
      kind: "image",
      url: String(url || "").trim(),
      alt: "",
      caption: "",
      width: "",
    };
  }

  function normalizeVideoItem(videoUrl, videoId) {
    const id = String(videoId || "").trim();
    const url = String(videoUrl || "").trim();
    return {
      kind: "video",
      videoId: id,
      url: url || (id ? `https://www.youtube.com/watch?v=${id}` : ""),
      caption: "",
    };
  }

  function isVideoItem(item) {
    return String(item?.kind || "").trim().toLowerCase() === "video";
  }

  function videoUrlFromCarouselItem(item) {
    const fromUrl = String(item?.url || "").trim();
    if (fromUrl) {
      return fromUrl;
    }
    const fromId = String(item?.videoId || "").trim();
    if (fromId) {
      return `https://www.youtube.com/watch?v=${fromId}`;
    }
    return "";
  }

  function catalogVideoUrls(row) {
    const primary = String(row?.VIDEO1 ?? row?.video01 ?? "").trim() || String(row?.VIDEO_1 ?? "").trim();
    const secondary = String(row?.VIDEO2 ?? row?.VIDEO3 ?? "").trim();
    const urls = [];
    if (primary) {
      urls.push(primary);
    }
    if (secondary && secondary !== primary) {
      urls.push(secondary);
    }
    return urls;
  }

  /**
   * VIDEO1 then VIDEO2 sit immediately after the first image.
   * @param {object[]} images
   * @param {object[]} videos
   * @returns {object[]}
   */
  function placeVideosAfterFirstImage(images, videos) {
    const items = Array.isArray(images) ? images.slice() : [];
    const clips = (Array.isArray(videos) ? videos : []).filter(Boolean).slice(0, 2);
    if (!clips.length) {
      return items;
    }
    if (items.length) {
      items.splice(1, 0, ...clips);
    } else {
      items.push(...clips);
    }
    return items;
  }

  /**
   * Build carousel items from a product row (matches generateProductBody order).
   * @param {object} row
   * @returns {object[]}
   */
  function productRowToCarouselItems(row) {
    const collectImages = window.productData?.collectProductImageUrls;
    const imageUrls = typeof collectImages === "function" ? collectImages(row) : [];
    const images = imageUrls.map((url) => normalizeImageItem(url));
    const parseId = getYoutubeParser();
    const videos = [];
    for (const url of catalogVideoUrls(row)) {
      const videoId = typeof parseId === "function" ? parseId(url) : null;
      if (!videoId) {
        continue;
      }
      videos.push(normalizeVideoItem(url, videoId));
    }
    return placeVideosAfterFirstImage(images, videos);
  }

  /**
   * Keep up to two videos, in order, as the slides immediately after the first image.
   * @param {object[]} items
   * @returns {object[]}
   */
  function enforceProductCarouselVideoPosition(items) {
    const list = Array.isArray(items) ? items.map((item) => ({ ...item })) : [];
    const images = [];
    const videos = [];
    for (const item of list) {
      if (isVideoItem(item)) {
        if (videos.length < 2) {
          videos.push(item);
        }
        continue;
      }
      images.push(item);
    }
    return placeVideosAfterFirstImage(images, videos);
  }

  /**
   * Write carousel items into product row IMAGE*, VIDEO1, and VIDEO2 fields.
   * @param {object[]} items
   * @param {object} baseRow
   * @returns {object}
   */
  function carouselItemsToProductRow(items, baseRow) {
    const row = baseRow && typeof baseRow === "object" ? { ...baseRow } : {};
    const ordered = enforceProductCarouselVideoPosition(items);

    for (let i = 1; i <= 10; i += 1) {
      row[`IMAGE${i}`] = "";
    }
    row.VIDEO1 = "";
    row.VIDEO2 = "";
    delete row.VIDEO3;

    const imageUrls = [];
    const videoUrls = [];
    for (const item of ordered) {
      if (isVideoItem(item)) {
        const url = videoUrlFromCarouselItem(item);
        if (url && videoUrls.length < 2) {
          videoUrls.push(url);
        }
        continue;
      }
      const url = String(item.url || item.src || "").trim();
      if (url) {
        imageUrls.push(url);
      }
    }

    for (let i = 0; i < 10; i += 1) {
      row[`IMAGE${i + 1}`] = imageUrls[i] || "";
    }
    row.VIDEO1 = videoUrls[0] || "";
    row.VIDEO2 = videoUrls[1] || "";

    return row;
  }

  window.productCarouselMap = {
    productRowToCarouselItems,
    enforceProductCarouselVideoPosition,
    carouselItemsToProductRow,
    videoUrlFromCarouselItem,
  };
})();
