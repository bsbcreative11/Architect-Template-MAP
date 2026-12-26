const $ = s => document.querySelector(s);
const el = (tag, cls, teks) => { const e = document.createElement(tag); if (cls) e.className = cls; if (teks) e.textContent = teks; return e; };
// Nama file: "MAP WP 15 A" -> MAP-WP-15-A
const slug = kode => kode.trim().replace(/\s+/g, "-");
const wa = no => "https://wa.me/62" + no.replace(/^0/, "");
const youtube = id => { const f = el("iframe"); f.src = "https://www.youtube-nocookie.com/embed/" + id; f.allowFullscreen = true; f.title = "Video"; return f; };

let data, info, aktif = "semua";

function foto(kode) {
  const box = el("span", "gambar"), img = el("img");
  img.loading = "lazy"; img.alt = kode;
  img.onerror = () => box.replaceChildren("Foto menyusul");
  img.src = `assets/foto/${slug(kode)}.jpg`;
  box.append(img);
  return box;
}

function render() {
  const q = $("#cari").value.toLowerCase();
  const daftar = $("#daftar"); daftar.replaceChildren();
  data.kategori.filter(k => aktif === "semua" || k.id === aktif).forEach(k => {
    const item = k.produk.filter(p => `${p.kode} ${p.nama} ${k.nama}`.toLowerCase().includes(q));
    if (!item.length) return;
    const grid = el("div", "grid");
    item.forEach(p => {
      const kartu = el("button", "kartu"), isi = el("span", "isi");
      isi.append(el("strong", "", p.kode), el("small", "", p.nama));
      kartu.append(foto(p.kode), isi);
      kartu.onclick = () => buka(k, p);
      grid.append(kartu);
    });
    daftar.append(el("h2", "", k.nama), el("p", "", `${k.deskripsi} (${k.area})`), grid);
  });
  if (!daftar.children.length) daftar.append(el("p", "", "Produk tidak ditemukan."));
}

function buka(k, p) {
  $("#d-judul").textContent = `${p.kode} – ${p.nama}`;
  $("#d-info").textContent = `${k.nama} • ${p.ukuran}`;
  const media = $("#d-media"), tab = $("#d-tab");
  const tampil = (tombol, isi) => { [...tab.children].forEach(b => b.classList.toggle("aktif", b === tombol)); media.replaceChildren(isi); };
  const pilihan = [
    ["Foto", () => foto(p.kode)],
    ["3D", () => {
      const box = el("div", "gambar"), m = el("model-viewer");
      m.setAttribute("camera-controls", ""); m.setAttribute("auto-rotate", ""); m.alt = p.kode;
      m.addEventListener("error", () => box.replaceChildren("Model 3D menyusul"));
      m.src = `assets/model/${slug(p.kode)}.glb`;
      box.append(m); return box;
    }],
  ];
  const video = p.video || k.video;
  if (video) pilihan.push(["Video", () => youtube(video)]);
  tab.replaceChildren(...pilihan.map(([nama, buat]) => { const b = el("button", "", nama); b.onclick = () => tampil(b, buat()); return b; }));
  tab.firstChild.click();
  $("#d-wa").href = wa(info.cabang[0].wa) + "?text=" + encodeURIComponent(`Halo, saya ingin tanya produk ${p.kode} (${k.nama}).`);
  $("#detail").showModal();
}

Promise.all(["data/produk.json", "data/info.json"].map(u => fetch(u).then(r => r.json()))).then(([d, i]) => {
  data = d; info = i;
  $("#nama").textContent = i.nama; $("#slogan").textContent = i.slogan;
  if (i.video_profil) $("#video-profil").append(youtube(i.video_profil));
  const chips = [{ id: "semua", nama: "Semua" }, ...d.kategori].map(k => {
    const b = el("button", k.id === aktif ? "aktif" : "", k.nama);
    b.onclick = () => { aktif = k.id; chips.forEach(c => c.classList.toggle("aktif", c === b)); render(); };
    return b;
  });
  $("#filter").append(...chips);
  i.cabang.forEach(c => {
    const box = el("div", "cabang");
    const a = el("a", "", "WhatsApp " + c.wa); a.href = wa(c.wa); a.target = "_blank";
    const m = el("a", "", "Google Maps"); m.href = c.peta; m.target = "_blank";
    box.append(el("strong", "", c.nama), a, m);
    $("#list-cabang").append(box);
  });
  Object.entries(i.sosial).forEach(([n, u]) => { const a = el("a", "", n); a.href = u; a.target = "_blank"; $("#sosial").append(a); });
  $("#cari").oninput = render;
  $("#detail .tutup").onclick = () => $("#detail").close();
  $("#detail").onclose = () => $("#d-media").replaceChildren();
  render();
});
