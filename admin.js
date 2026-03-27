const ADMIN_SESSION_KEY = "live_importadora_admin_session";

if (localStorage.getItem(ADMIN_SESSION_KEY) !== "true") {
  window.location.href = "login.html";
}

const vendorForm = document.getElementById("vendorForm");
const adminRecords = document.getElementById("adminRecords");
const adminCount = document.getElementById("adminCount");
const logoutBtn = document.getElementById("logoutBtn");
const sortCategory = document.getElementById("sortCategory");

const formTitle = document.getElementById("formTitle");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const editIdInput = document.getElementById("editId");

const nameInput = document.getElementById("name");
const categoryInput = document.getElementById("adminCategory");
const cityInput = document.getElementById("city");
const scheduleInput = document.getElementById("schedule");
const whatsappInput = document.getElementById("whatsapp");
const tiktokInput = document.getElementById("tiktok");
const imageInput = document.getElementById("image");
const imageFileInput = document.getElementById("imageFile");
const imagePreview = document.getElementById("imagePreview");
const descriptionInput = document.getElementById("description");

let vendors = [];

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function setImagePreview(src) {
  if (!src) {
    imagePreview.src = "";
    imagePreview.classList.add("hidden");
    return;
  }
  imagePreview.src = src;
  imagePreview.classList.remove("hidden");
}

function resetForm() {
  vendorForm.reset();
  editIdInput.value = "";
  formTitle.textContent = "Agregar nuevo vendedor";
  submitBtn.textContent = "Guardar vendedor";
  cancelEditBtn.classList.add("hidden");
  setImagePreview("");
}

function loadVendorIntoForm(vendor) {
  editIdInput.value = vendor.id;
  nameInput.value = vendor.name;
  categoryInput.value = vendor.category;
  cityInput.value = vendor.city;
  scheduleInput.value = vendor.schedule;
  whatsappInput.value = vendor.whatsapp;
  tiktokInput.value = vendor.tiktok;
  imageInput.value = vendor.image_url || "";
  descriptionInput.value = vendor.description;
  imageFileInput.value = "";

  setImagePreview(vendor.image_url || "");

  formTitle.textContent = "Editar vendedor";
  submitBtn.textContent = "Actualizar vendedor";
  cancelEditBtn.classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function uploadImage(file) {
  const extension = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
  const filePath = fileName;

  const { error: uploadError } = await supabaseClient
    .storage
    .from("vendors")
    .upload(filePath, file);

  if (uploadError) {
    throw uploadError;
  }

  const { data } = supabaseClient
    .storage
    .from("vendors")
    .getPublicUrl(filePath);

  return data.publicUrl;
}

function getFilteredVendors() {
  const selectedCategory = sortCategory.value;
  let filtered = [...vendors];

  if (selectedCategory !== "all") {
    filtered = filtered.filter(v => v.category === selectedCategory);
  }

  filtered.sort((a, b) => {
    const byCategory = a.category.localeCompare(b.category, "es");
    if (byCategory !== 0) return byCategory;
    return a.name.localeCompare(b.name, "es");
  });

  return filtered;
}

function renderAdminRecords() {
  adminRecords.innerHTML = "";
  const filtered = getFilteredVendors();

  if (!filtered.length) {
    adminRecords.innerHTML = `<p class="admin-note">No hay registros para esta categoría.</p>`;
    adminCount.textContent = "0 registros";
    return;
  }

  filtered.forEach(vendor => {
    const item = document.createElement("div");
    item.className = "admin-record-item";

    item.innerHTML = `
      <div class="admin-record-meta">
        <h4>${escapeHtml(vendor.name)}</h4>
        <p>${escapeHtml(vendor.category)} · ${escapeHtml(vendor.city)}</p>
      </div>
      <div class="record-actions">
        <button class="edit-btn" data-id="${vendor.id}">Editar</button>
        <button class="delete-btn" data-id="${vendor.id}">Eliminar</button>
      </div>
    `;

    adminRecords.appendChild(item);
  });

  adminCount.textContent = `${filtered.length} registro${filtered.length > 1 ? "s" : ""}`;

  document.querySelectorAll(".edit-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const vendor = vendors.find(v => v.id === Number(btn.dataset.id));
      if (vendor) loadVendorIntoForm(vendor);
    });
  });

  document.querySelectorAll(".delete-btn").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.id);

      const { error } = await supabaseClient
        .from("vendors")
        .delete()
        .eq("id", id);

      if (error) {
        console.error(error);
        alert("No se pudo eliminar el registro.");
        return;
      }

      await loadAdminVendors();

      if (Number(editIdInput.value) === id) {
        resetForm();
      }
    });
  });
}

async function loadAdminVendors() {
  const { data, error } = await supabaseClient
    .from("vendors")
    .select("*")
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Error cargando vendedores:", error);
    adminRecords.innerHTML = `<p class="admin-note">No se pudieron cargar los registros.</p>`;
    return;
  }

  vendors = data || [];
  renderAdminRecords();
}

imageFileInput.addEventListener("change", () => {
  const file = imageFileInput.files[0];
  if (!file) return;
  const localUrl = URL.createObjectURL(file);
  setImagePreview(localUrl);
});

imageInput.addEventListener("input", () => {
  const url = imageInput.value.trim();
  if (url) {
    setImagePreview(url);
  } else if (!imageFileInput.files[0]) {
    setImagePreview("");
  }
});

vendorForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  try {
    let finalImageUrl = imageInput.value.trim();

    if (imageFileInput.files[0]) {
      finalImageUrl = await uploadImage(imageFileInput.files[0]);
    }

    const vendorData = {
      name: nameInput.value.trim(),
      category: categoryInput.value,
      city: cityInput.value.trim(),
      schedule: scheduleInput.value.trim(),
      description: descriptionInput.value.trim(),
      whatsapp: whatsappInput.value.trim(),
      tiktok: tiktokInput.value.trim(),
      image_url: finalImageUrl || null
    };

    if (editIdInput.value) {
      const { error } = await supabaseClient
        .from("vendors")
        .update(vendorData)
        .eq("id", Number(editIdInput.value));

      if (error) throw error;
    } else {
      const { error } = await supabaseClient
        .from("vendors")
        .insert(vendorData);

      if (error) throw error;
    }

    resetForm();
    await loadAdminVendors();
  } catch (error) {
    console.error(error);
    alert("Hubo un problema al guardar el vendedor.");
  }
});

cancelEditBtn.addEventListener("click", () => {
  resetForm();
});

sortCategory.addEventListener("change", () => {
  renderAdminRecords();
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem(ADMIN_SESSION_KEY);
  window.location.href = "login.html";
});

loadAdminVendors();