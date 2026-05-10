// Helper de chargement de photo depuis le poste de l'utilisateur.
// Lit un fichier image, le redimensionne (max ~800 px de large) via canvas,
// et produit une data URL utilisable directement comme image_url côté API.
//
// Usage:
//   window.imageUpload.bind({
//     fileInput: document.querySelector('input[type=file]'),
//     urlInput: document.querySelector('input[name="image_url"]'),
//     previewImg: document.querySelector('img.preview'),
//     errorEl: document.querySelector('.upload-error'),
//   });
(function () {
  const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
  const MAX_RAW_SIZE = 2 * 1024 * 1024; // 2 Mo avant compression
  const MAX_WIDTH = 800;
  const JPEG_QUALITY = 0.82;

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Lecture du fichier impossible."));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Image illisible."));
      img.src = dataUrl;
    });
  }

  async function compressToDataUrl(file) {
    const rawDataUrl = await readFileAsDataURL(file);
    const img = await loadImage(rawDataUrl);

    let targetW = img.naturalWidth;
    let targetH = img.naturalHeight;
    if (targetW > MAX_WIDTH) {
      const ratio = MAX_WIDTH / targetW;
      targetW = MAX_WIDTH;
      targetH = Math.round(img.naturalHeight * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // PNG conserve la transparence; sinon JPEG plus léger.
    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    return canvas.toDataURL(outputType, JPEG_QUALITY);
  }

  function setError(errorEl, message) {
    if (!errorEl) {
      if (message) alert(message);
      return;
    }
    errorEl.textContent = message || "";
  }

  function bind(opts) {
    const { fileInput, urlInput, previewImg, errorEl } = opts || {};
    if (!fileInput || !urlInput) return;

    // Preview initial si une URL est déjà présente.
    if (previewImg && urlInput.value) {
      previewImg.src = urlInput.value;
      previewImg.classList.remove("hidden");
    }

    // Si l'utilisateur tape ou colle une URL, mettre à jour le preview.
    urlInput.addEventListener("input", () => {
      if (!previewImg) return;
      const v = urlInput.value.trim();
      if (v) {
        previewImg.src = v;
        previewImg.classList.remove("hidden");
      } else {
        previewImg.removeAttribute("src");
        previewImg.classList.add("hidden");
      }
    });

    fileInput.addEventListener("change", async () => {
      setError(errorEl, "");
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;

      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError(errorEl, "Format non supporté. Utilisez JPG, PNG ou WebP.");
        fileInput.value = "";
        return;
      }
      if (file.size > MAX_RAW_SIZE) {
        setError(errorEl, "Image trop volumineuse (max 2 Mo).");
        fileInput.value = "";
        return;
      }

      try {
        const dataUrl = await compressToDataUrl(file);
        urlInput.value = dataUrl;
        if (previewImg) {
          previewImg.src = dataUrl;
          previewImg.classList.remove("hidden");
        }
      } catch (err) {
        setError(errorEl, err.message || "Échec du chargement de l'image.");
        fileInput.value = "";
      }
    });
  }

  window.imageUpload = { bind };
})();
