// app.js
const API = axios.create({
  baseURL: "https://jsonplaceholder.typicode.com",
  timeout: 10000
});

// --- DOM Referansları ---
const tabs = {
  usersBtn: document.getElementById("tab-users"),
  postsBtn: document.getElementById("tab-posts"),
  usersSection: document.getElementById("section-users"),
  postsSection: document.getElementById("section-posts"),
};

const userList = document.getElementById("user-list");
const loadUsersBtn = document.getElementById("load-users");
const userSearch = document.getElementById("user-search");
const usersLoading = document.getElementById("users-loading");

const postList = document.getElementById("post-list");
const loadPostsBtn = document.getElementById("load-posts");
const loadMoreBtn = document.getElementById("load-more");
const postsLoading = document.getElementById("posts-loading");
const pageInfo = document.getElementById("page-info");
const refreshPostsBtn = document.getElementById("refresh-posts");

const postForm = document.getElementById("post-form");
const cancelEditBtn = document.getElementById("cancel-edit");

// Modal Referansları
const modal = document.getElementById("confirm-modal");
const confirmYes = document.getElementById("confirm-yes");
const confirmNo = document.getElementById("confirm-no");
let confirmResolve = null;

// --- YARDIMCI FONKSİYONLAR ---
function toastError(msg) {
  iziToast.error({
    title: 'Hata',
    message: msg,
    position: 'topRight',
    timeout: 4000
  });
}

function toastSuccess(msg) {
  iziToast.success({
    title: 'Başarılı',
    message: msg,
    position: 'topRight',
    timeout: 2000
  });
}

function escapeHtml(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const cache = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (e) {
      return null
    }
  },
  set(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }
};

// --- TAB (SEKME) YÖNETİMİ ---
function switchTab(target) {
  // Önce hepsini pasif yap ve gizle
  tabs.usersBtn.classList.remove('active');
  tabs.postsBtn.classList.remove('active');
  tabs.usersSection.classList.add('hidden');
  tabs.postsSection.classList.add('hidden');

  // Hedef sekmeyi aktif yap ve göster
  if (target === 'users') {
    tabs.usersBtn.classList.add('active');
    tabs.usersSection.classList.remove('hidden');
  } else if (target === 'posts') {
    tabs.postsBtn.classList.add('active');
    tabs.postsSection.classList.remove('hidden');
  }
}

tabs.usersBtn.addEventListener('click', () => switchTab('users'));
tabs.postsBtn.addEventListener('click', () => switchTab('posts'));


// --- MODAL MANTIĞI ---
function closeConfirmModal(value) {
  if (typeof confirmResolve === 'function') {
    confirmResolve(value);
    confirmResolve = null;
  }
  modal.classList.add('hidden');
}

function confirmDialog(title = 'Emin misin?', body = '') {
  return new Promise(resolve => {
    confirmResolve = resolve;
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-body').textContent = body;
    modal.classList.remove('hidden');
  });
}

confirmYes.addEventListener('click', () => closeConfirmModal(true));
confirmNo.addEventListener('click', () => closeConfirmModal(false));
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeConfirmModal(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
    closeConfirmModal(false);
  }
});


// --- KULLANICI İŞLEMLERİ ---

// 1. Kullanıcıları Yükle
async function loadUsers() {
  usersLoading.classList.remove('hidden');
  try {
    // Cache kontrolü (isteğe bağlı, demo için güzel)
    const cached = cache.get('users');
    if (cached && cached.length) {
      renderUsers(cached);
      usersLoading.classList.add('hidden');
      // Arka planda yine de güncel veriyi çekip cache'i tazeleyebiliriz
    }

    const res = await API.get('/users');
    cache.set('users', res.data);
    renderUsers(res.data);
  } catch (err) {
    toastError('Kullanıcılar alınamadı.');
    console.error(err);
  } finally {
    usersLoading.classList.add('hidden');
  }
}
loadUsersBtn.addEventListener('click', loadUsers);

// 2. Kullanıcıları Ekrana Bas
function renderUsers(users) {
  if (!users || !users.length) {
    userList.innerHTML = '<li>Kullanıcı bulunamadı.</li>';
    return;
  }
  userList.innerHTML = users.map(u => `
    <li>
      <div>
        <strong>${escapeHtml(u.name)}</strong>
        <div class="meta">@${escapeHtml(u.username)} | ${escapeHtml(u.email)}</div>
        <div class="meta" style="font-size: 0.85rem; margin-top:4px;">🏢 ${escapeHtml(u.company?.name)}</div>
      </div>
      <div>
        <button class="secondary" data-userid="${u.id}">Detay</button>
      </div>
    </li>
  `).join('');
}

// 3. Kullanıcı Arama (Debounce ile)
let searchTimeout;
userSearch.addEventListener('input', (e) => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    const q = e.target.value.trim().toLowerCase();
    const allUsers = cache.get('users') || [];
    if (!q) {
      renderUsers(allUsers);
      return;
    }
    // Basit client-side filtreleme
    const filtered = allUsers.filter(u =>
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q)
    );
    renderUsers(filtered);
  }, 300);
});

// 4. Kullanıcı Detay Gösterme (EKSİK OLAN KISIM BURASIYDI)
userList.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-userid]');
  if (!btn) return;

  const userId = btn.dataset.userid;
  // Butonu geçici olarak disable edelim
  btn.disabled = true;
  btn.textContent = 'Yükleniyor...';

  try {
    // API'den detay çekiyoruz
    const res = await API.get(`/users/${userId}`);
    const user = res.data;

    // Detayları iziToast ile gösterelim (veya özel bir modal yapabilirsin)
    iziToast.info({
      title: user.name,
      message: `
        <br><b>Email:</b> ${user.email}
        <br><b>Tel:</b> ${user.phone}
        <br><b>Web:</b> ${user.website}
        <br><b>Adres:</b> ${user.address.street}, ${user.address.city}
        <br><b>Şirket:</b> ${user.company.name}
      `,
      position: 'center',
      timeout: 10000, // 10 saniye ekranda kalsın
      closeOnEscape: true,
      overlay: true
    });

  } catch (err) {
    toastError('Kullanıcı detayları alınamadı.');
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Detay';
  }
});


// --- GÖNDERİ (POST) İŞLEMLERİ ---

let postsPage = 1;
const POSTS_LIMIT = 5;
let isLoadingPosts = false;
let editPostId = null;

// 1. Gönderileri Getir (Sayfalama ile)
async function loadPosts() {
  if (isLoadingPosts) return;
  isLoadingPosts = true;
  postsLoading.classList.remove('hidden');
  loadMoreBtn.disabled = true;

  try {
    // Query parametreleri: _limit ve _page
    const res = await API.get('/posts', {
      params: {
        _limit: POSTS_LIMIT,
        _page: postsPage
      }
    });

    if (res.data && res.data.length > 0) {
      appendPosts(res.data);
      postsPage++;
      pageInfo.textContent = `${(postsPage - 1) * POSTS_LIMIT} gönderi gösteriliyor`;
    } else {
      loadMoreBtn.classList.add('hidden'); // Artık yüklenecek bir şey yok
      toastSuccess('Tüm gönderiler yüklendi.');
    }

  } catch (err) {
    toastError('Gönderiler alınamadı.');
    console.error(err);
  } finally {
    isLoadingPosts = false;
    postsLoading.classList.add('hidden');
    loadMoreBtn.disabled = false;
  }
}

// İlk yükleme butonu
loadPostsBtn.addEventListener('click', () => {
  postsPage = 1;
  postList.innerHTML = '';
  loadMoreBtn.classList.remove('hidden');
  loadPosts();
});

// Daha fazla yükle butonu
loadMoreBtn.addEventListener('click', loadPosts);

// Yenile butonu
refreshPostsBtn.addEventListener('click', () => {
  postsPage = 1;
  postList.innerHTML = '';
  loadMoreBtn.classList.remove('hidden');
  loadPosts();
  toastSuccess('Liste yenilendi.');
});

// 2. Gönderileri Listeye Ekle
function appendPosts(posts) {
  const html = posts.map(p => `
    <li id="post-${p.id}">
      <div style="flex: 1; padding-right: 1rem;">
        <strong>${escapeHtml(p.title)}</strong>
        <p class="meta">${escapeHtml(p.body)}</p>
      </div>
      <div class="post-actions" style="flex-shrink: 0;">
        <button class="secondary" data-edit="${p.id}">Düzenle</button>
        <button class="danger" data-delete="${p.id}">Sil</button>
      </div>
    </li>
  `).join('');
  postList.insertAdjacentHTML('beforeend', html);
}

// 3. Gönderi Ekleme & Güncelleme (Form Submit)
postForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = postForm.title.value.trim();
  const body = postForm.body.value.trim();

  if (!title || !body) {
    toastError('Lütfen başlık ve içerik girin.');
    return;
  }

  const submitBtn = postForm.querySelector('button[type="submit"]');
  const originalBtnText = submitBtn.textContent;
  submitBtn.disabled = true;
  submitBtn.textContent = 'İşleniyor...';

  try {
    if (editPostId) {
      // --- GÜNCELLEME (PATCH) ---
      await API.patch(`/posts/${editPostId}`, {
        title,
        body
      });
      
      // Arayüzü güncelle (Optimistic UI update)
      const postEl = document.getElementById(`post-${editPostId}`);
      if (postEl) {
        postEl.querySelector('strong').textContent = title;
        postEl.querySelector('.meta').textContent = body;
      }
      
      toastSuccess('Gönderi güncellendi!');
      cancelEditMode();

    } else {
      // --- YENİ EKLEME (POST) ---
      // JSONPlaceholder'da yeni eklenenlerin ID'si hep 101 döner, 
      // bu yüzden gerçek bir uygulamada bu ID backend'den gelir.
      const res = await API.post('/posts', {
        title,
        body,
        userId: 1 // Varsayılan bir user ID
      });
      
      toastSuccess('Yeni gönderi eklendi!');
      
      // Yeni gönderiyi listenin en başına sahte bir şekilde ekleyelim
      // (Gerçek ID çakışmasını önlemek için rastgele bir ID veriyoruz demo için)
      const fakeId = Date.now(); 
      const newPostHtml = `
        <li id="post-${fakeId}" style="background-color: #f0fff4">
          <div style="flex: 1; padding-right: 1rem;">
            <strong>${escapeHtml(title)}</strong>
            <p class="meta">${escapeHtml(body)}</p>
          </div>
          <div class="post-actions">
             <small class="meta">Yeni eklendi (Demo)</small>
          </div>
        </li>
      `;
      postList.insertAdjacentHTML('afterbegin', newPostHtml);
      postForm.reset();
    }
  } catch (err) {
    toastError('İşlem başarısız oldu.');
    console.error(err);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = originalBtnText;
  }
});

// 4. Düzenle / Sil Butonları (Event Delegation)
postList.addEventListener('click', async (e) => {
  const editBtn = e.target.closest('[data-edit]');
  const deleteBtn = e.target.closest('[data-delete]');

  // DÜZENLEME MODUNA GEÇ
  if (editBtn) {
    const id = editBtn.dataset.edit;
    const postEl = document.getElementById(`post-${id}`);
    // Mevcut veriyi forma doldur
    postForm.title.value = postEl.querySelector('strong').textContent;
    postForm.body.value = postEl.querySelector('.meta').textContent;
    
    editPostId = id;
    cancelEditBtn.classList.remove('hidden');
    postForm.querySelector('button[type="submit"]').textContent = 'Güncelle';
    
    // Forma scroll yap
    postForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // SİLME İŞLEMİ
  if (deleteBtn) {
    const id = deleteBtn.dataset.delete;
    const confirmed = await confirmDialog('Gönderiyi Sil', 'Bu gönderiyi gerçekten silmek istiyor musunuz? Bu işlem geri alınamaz.');
    
    if (confirmed) {
      try {
        await API.delete(`/posts/${id}`);
        // Başarılı olursa arayüzden kaldır
        const postEl = document.getElementById(`post-${id}`);
        if (postEl) {
          postEl.style.opacity = '0.5';
          setTimeout(() => postEl.remove(), 500);
        }
        toastSuccess('Gönderi silindi.');
      } catch (err) {
        toastError('Silme işlemi başarısız.');
      }
    }
  }
});

// Düzenlemeyi İptal Et
function cancelEditMode() {
  editPostId = null;
  postForm.reset();
  cancelEditBtn.classList.add('hidden');
  postForm.querySelector('button[type="submit"]').textContent = 'Ekle';
}
cancelEditBtn.addEventListener('click', cancelEditMode);


// --- BAŞLANGIÇ ---
// Sayfa yüklendiğinde çalışacaklar
window.addEventListener('DOMContentLoaded', () => {
  // Modal'ın kapalı olduğundan emin ol (CSS !important ile zaten çözdük ama garanti olsun)
  modal.classList.add('hidden');
  
  // İlk açılışta gönderileri yükle
  loadPosts();
});