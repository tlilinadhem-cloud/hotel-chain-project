/* =====================================================
   LuxStay — Application de chaîne hôtelière
   Projet Front-End : HTML + CSS + JavaScript Vanilla
   ===================================================== */

/* ====================== DONNÉES STATIQUES ======================
   En production on utiliserait une vraie API REST.
   Ici on simule une API avec un fichier JSON local et Fetch API.
=================================================================*/

// Liste d'hôtels simulée (utilisée comme fallback si fetch échoue)
const HOTELS_FALLBACK = [
    { id: 1, name: "Le Grand Palace", city: "Paris", price: 320, rating: 5, image: "https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600" },
    { id: 2, name: "Riviera Resort", city: "Nice", price: 240, rating: 4, image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600" },
    { id: 3, name: "Alpine Lodge", city: "Chamonix", price: 180, rating: 4, image: "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=600" },
    { id: 4, name: "Ocean View Hotel", city: "Biarritz", price: 270, rating: 5, image: "https://images.unsplash.com/photo-1564501049412-61c2a3083791?w=600" },
    { id: 5, name: "Château Royal", city: "Versailles", price: 420, rating: 5, image: "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=600" },
    { id: 6, name: "Marina Bay Hotel", city: "Marseille", price: 200, rating: 4, image: "https://images.unsplash.com/photo-1455587734955-081b22074882?w=600" },
    { id: 7, name: "Vineyard Estate", city: "Bordeaux", price: 290, rating: 4, image: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600" },
    { id: 8, name: "Sunset Boutique", city: "Cannes", price: 350, rating: 5, image: "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?w=600" }
];

/* ====================== ÉTAT GLOBAL ====================== */
let allHotels = [];                       // Tous les hôtels chargés
let favorites = loadFavorites();          // Favoris depuis localStorage
let currentHotel = null;                  // Hôtel pour la réservation

/* ====================== SÉLECTEURS DOM ====================== */
const hotelsGrid = document.getElementById('hotelsGrid');
const favoritesGrid = document.getElementById('favoritesGrid');
const loader = document.getElementById('loader');
const searchInput = document.getElementById('searchInput');
const cityFilter = document.getElementById('cityFilter');
const sortSelect = document.getElementById('sortSelect');
const favCount = document.getElementById('favCount');
const themeToggle = document.getElementById('themeToggle');
const modal = document.getElementById('modal');
const closeModal = document.getElementById('closeModal');
const reservationForm = document.getElementById('reservationForm');
const toast = document.getElementById('toast');
const noFav = document.getElementById('noFav');

/* ====================== INITIALISATION ====================== */
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    fetchHotels();
    setupEventListeners();
    updateFavCount();
});

/* ====================== FETCH API ======================
   Simule une requête vers une API distante.
   On utilise une vraie API publique pour démontrer Fetch.
=========================================================*/
async function fetchHotels() {
    loader.style.display = 'block';

    try {
        // Démo Fetch API : on enrichit nos données locales avec des descriptions générées
        // via une API publique (JSONPlaceholder pour exemple)
        const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=8');

        if (!response.ok) throw new Error('Erreur réseau');

        const posts = await response.json();

        // On fusionne les données locales avec les descriptions distantes
        allHotels = HOTELS_FALLBACK.map((hotel, index) => ({
            ...hotel,
            description: posts[index] ? posts[index].title : 'Un hôtel d\'exception.'
        }));

        showToast('✅ Hôtels chargés avec succès');
    } catch (error) {
        console.warn('Fetch échoué, utilisation des données locales :', error);
        allHotels = HOTELS_FALLBACK;
        showToast('⚠ Mode hors-ligne activé');
    } finally {
        loader.style.display = 'none';
        populateCityFilter();
        renderHotels(allHotels);
        renderFavorites();
    }
}

/* ====================== AFFICHAGE DES HÔTELS ====================== */
function renderHotels(hotels) {
    hotelsGrid.innerHTML = '';

    if (hotels.length === 0) {
        hotelsGrid.innerHTML = '<p class="empty-msg">Aucun hôtel trouvé.</p>';
        return;
    }

    hotels.forEach(hotel => {
        const card = createHotelCard(hotel);
        hotelsGrid.appendChild(card);
    });
}

// Création d'une carte hôtel via le DOM (createElement)
function createHotelCard(hotel) {
    const card = document.createElement('div');
    card.className = 'hotel-card';

    const isFav = favorites.includes(hotel.id);
    const stars = '★'.repeat(hotel.rating) + '☆'.repeat(5 - hotel.rating);

    card.innerHTML = `
        <img src="${hotel.image}" alt="${hotel.name}" class="hotel-img"
             onerror="this.src='https://via.placeholder.com/600x400?text=Hotel'" />
        <div class="hotel-info">
            <h3 class="hotel-name">${hotel.name}</h3>
            <p class="hotel-city">📍 ${hotel.city}</p>
            <p class="hotel-rating">${stars}</p>
            <p class="hotel-price">${hotel.price} € / nuit</p>
            <div class="card-actions">
                <button class="btn-card btn-reserve" data-id="${hotel.id}">Réserver</button>
                <button class="btn-card btn-fav ${isFav ? 'active' : ''}" data-id="${hotel.id}" title="Favori">
                    ${isFav ? '♥' : '♡'}
                </button>
            </div>
        </div>
    `;

    // Délégation d'événements sur les boutons de la carte
    card.querySelector('.btn-reserve').addEventListener('click', () => openReservation(hotel));
    card.querySelector('.btn-fav').addEventListener('click', () => toggleFavorite(hotel.id));

    return card;
}

/* ====================== FILTRES ET TRI ====================== */
function populateCityFilter() {
    const cities = [...new Set(allHotels.map(h => h.city))].sort();
    cities.forEach(city => {
        const option = document.createElement('option');
        option.value = city;
        option.textContent = city;
        cityFilter.appendChild(option);
    });
}

function applyFilters() {
    const search = searchInput.value.toLowerCase();
    const city = cityFilter.value;
    const sort = sortSelect.value;

    let filtered = allHotels.filter(hotel => {
        const matchSearch = hotel.name.toLowerCase().includes(search) ||
                            hotel.city.toLowerCase().includes(search);
        const matchCity = !city || hotel.city === city;
        return matchSearch && matchCity;
    });

    // Tri dynamique
    switch (sort) {
        case 'price-asc':  filtered.sort((a, b) => a.price - b.price); break;
        case 'price-desc': filtered.sort((a, b) => b.price - a.price); break;
        case 'rating':     filtered.sort((a, b) => b.rating - a.rating); break;
    }

    renderHotels(filtered);
}

/* ====================== FAVORIS (localStorage) ====================== */
function loadFavorites() {
    const stored = localStorage.getItem('luxstay_favorites');
    return stored ? JSON.parse(stored) : [];
}

function saveFavorites() {
    localStorage.setItem('luxstay_favorites', JSON.stringify(favorites));
}

function toggleFavorite(id) {
    const index = favorites.indexOf(id);
    if (index === -1) {
        favorites.push(id);
        showToast('♥ Ajouté aux favoris');
    } else {
        favorites.splice(index, 1);
        showToast('Retiré des favoris');
    }
    saveFavorites();
    updateFavCount();
    renderHotels(getFilteredHotels());
    renderFavorites();
}

function renderFavorites() {
    favoritesGrid.innerHTML = '';
    const favHotels = allHotels.filter(h => favorites.includes(h.id));

    if (favHotels.length === 0) {
        favoritesGrid.innerHTML = '<p class="empty-msg">Aucun hôtel en favori pour l\'instant.</p>';
        return;
    }

    favHotels.forEach(hotel => {
        favoritesGrid.appendChild(createHotelCard(hotel));
    });
}

function updateFavCount() {
    favCount.textContent = favorites.length;
}

function getFilteredHotels() {
    return allHotels; // Simplification : on conserve les filtres dans applyFilters
}

/* ====================== RÉSERVATION (sessionStorage) ====================== */
function openReservation(hotel) {
    currentHotel = hotel;
    document.getElementById('modalTitle').textContent = `Réserver - ${hotel.name}`;
    modal.classList.remove('hidden');

    // On précharge les données depuis sessionStorage si l'utilisateur a déjà saisi
    const draft = sessionStorage.getItem('reservation_draft');
    if (draft) {
        const data = JSON.parse(draft);
        document.getElementById('resName').value = data.name || '';
        document.getElementById('resEmail').value = data.email || '';
    }
}

reservationForm?.addEventListener('submit', (e) => {
    e.preventDefault();

    const reservation = {
        hotel: currentHotel.name,
        city: currentHotel.city,
        name: document.getElementById('resName').value,
        email: document.getElementById('resEmail').value,
        date: document.getElementById('resDate').value,
        nights: document.getElementById('resNights').value,
        total: currentHotel.price * document.getElementById('resNights').value
    };

    // Sauvegarde session (effacée à la fermeture du navigateur)
    sessionStorage.setItem('reservation_draft', JSON.stringify({
        name: reservation.name,
        email: reservation.email
    }));

    // Historique des réservations en localStorage
    const history = JSON.parse(localStorage.getItem('reservations') || '[]');
    history.push({ ...reservation, createdAt: new Date().toISOString() });
    localStorage.setItem('reservations', JSON.stringify(history));

    showToast(`✅ Réservation confirmée ! Total : ${reservation.total} €`);
    modal.classList.add('hidden');
    reservationForm.reset();
});

/* ====================== THÈME (localStorage) ====================== */
function loadTheme() {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
        document.body.classList.add('dark');
        themeToggle.textContent = '☀';
    }
}

function toggleTheme() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    themeToggle.textContent = isDark ? '☀' : '🌙';
}

/* ====================== TOAST NOTIFICATIONS ====================== */
function showToast(message) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2500);
}

/* ====================== EVENT LISTENERS ====================== */
function setupEventListeners() {
    searchInput.addEventListener('input', applyFilters);
    cityFilter.addEventListener('change', applyFilters);
    sortSelect.addEventListener('change', applyFilters);
    themeToggle.addEventListener('click', toggleTheme);
    closeModal.addEventListener('click', () => modal.classList.add('hidden'));

    // Fermer le modal en cliquant en dehors
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });

    // Navigation : effet "active" sur lien actuel
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            document.querySelectorAll('.nav-links a').forEach(l => l.classList.remove('active'));
            link.classList.add('active');
        });
    });

    // Échap pour fermer le modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') modal.classList.add('hidden');
    });
}
