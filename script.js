const vendorsGrid = document.getElementById("vendorsGrid");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const resultsCount = document.getElementById("resultsCount");
const categoryButtons = document.querySelectorAll(".category-card");

let vendors = [];

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function renderVendors(list) {
  vendorsGrid.innerHTML = "";

  if (!list.length) {
    vendorsGrid.innerHTML = `
      <div class="vendor-card">
        <div class="vendor-content">
          <div class="vendor-name">No se encontraron vendedores</div>
          <p class="vendor-description">Pruebe cambiando el filtro o el texto de búsqueda.</p>
        </div>
      </div>
    `;
    resultsCount.textContent = "0 vendedores";
    return;
  }

  list.forEach(vendor => {
    const imageUrl = vendor.image_url ? escapeHtml(vendor.image_url) : "";

    const card = document.createElement("div");
    card.className = "vendor-card";

    card.innerHTML = `
      <div class="vendor-cover" style="background-image:url('${imageUrl}')"></div>
      <div class="vendor-content">
        <div class="vendor-header">
          <div>
            <div class="vendor-name">${escapeHtml(vendor.name)}</div>
            <div class="vendor-category">${escapeHtml(vendor.category)}</div>
          </div>
        </div>

        <p class="vendor-description">${escapeHtml(vendor.description)}</p>

        <div class="vendor-info">
          <strong>Ciudad:</strong> ${escapeHtml(vendor.city)}<br>
          <strong>Horario:</strong> ${escapeHtml(vendor.schedule)}
        </div>

        <div class="vendor-actions">
          <a href="${escapeHtml(vendor.whatsapp)}" target="_blank" class="btn-primary">WhatsApp</a>
          <a href="${escapeHtml(vendor.tiktok)}" target="_blank" class="btn-secondary">Ver TikTok</a>
        </div>
      </div>
    `;

    vendorsGrid.appendChild(card);
  });

  resultsCount.textContent = `${list.length} vendedor${list.length > 1 ? "es" : ""}`;
}

function filterVendors() {
  const searchText = searchInput.value.toLowerCase().trim();
  const selectedCategory = categoryFilter.value;

  const filtered = vendors.filter(vendor => {
    const matchesSearch =
      (vendor.name || "").toLowerCase().includes(searchText) ||
      (vendor.category || "").toLowerCase().includes(searchText) ||
      (vendor.city || "").toLowerCase().includes(searchText);

    const matchesCategory =
      selectedCategory === "all" || vendor.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  renderVendors(filtered);
}

async function loadVendors() {
  const { data, error } = await supabaseClient
    .from("vendors")
    .select("*")
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Error cargando vendedores:", error);
    vendorsGrid.innerHTML = `
      <div class="vendor-card">
        <div class="vendor-content">
          <div class="vendor-name">Error cargando vendedores</div>
          <p class="vendor-description">Revise la conexión con Supabase o las policies.</p>
        </div>
      </div>
    `;
    return;
  }

  vendors = data || [];
  filterVendors();
}

function subscribeToVendorChanges() {
  supabaseClient
    .channel("public:vendors")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "vendors" },
      async () => {
        await loadVendors();
      }
    )
    .subscribe();
}

searchInput.addEventListener("input", filterVendors);
categoryFilter.addEventListener("change", filterVendors);

categoryButtons.forEach(button => {
  button.addEventListener("click", () => {
    categoryFilter.value = button.dataset.category;
    filterVendors();
    document.getElementById("vendedores").scrollIntoView({ behavior: "smooth" });
  });
});

loadVendors();
subscribeToVendorChanges();