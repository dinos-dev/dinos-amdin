// 전역 변수
let feedsData = [];
let filteredFeeds = [];

// DOM 요소들
const feedsList = document.getElementById('feedsList');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const filterBtns = document.querySelectorAll('.filter-btn');
const loadingIndicator = document.getElementById('loadingIndicator');
const feedModal = document.getElementById('feedModal');
const jsonModal = document.getElementById('jsonModal');
const closeModal = document.getElementById('closeModal');
const closeJsonModal = document.getElementById('closeJsonModal');
const modalBody = document.getElementById('modalBody');
const jsonContent = document.getElementById('jsonContent');

// 통계 요소들
const totalFeedsEl = document.getElementById('totalFeeds');
const totalRestaurantsEl = document.getElementById('totalRestaurants');
const totalMenusEl = document.getElementById('totalMenus');

// 초기화
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
});

// 앱 초기화
async function initializeApp() {
    showLoading(true);
    
    try {
        // 실제 데이터를 로드하는 경우
        const response = await fetch('dinos_db.feeds.json');
        feedsData = await response.json();
        
        // 개발용: 하드코딩된 샘플 데이터 사용 (백업용)
        // feedsData = getSampleData();
        
        filteredFeeds = [...feedsData];
        renderFeeds();
        updateStats();
        
    } catch (error) {
        console.error('데이터 로드 중 오류 발생:', error);
        console.log('샘플 데이터로 대체합니다.');
        // 에러 발생 시 샘플 데이터 사용
        feedsData = getSampleData();
        filteredFeeds = [...feedsData];
        renderFeeds();
        updateStats();
    } finally {
        showLoading(false);
    }
}

// 이벤트 리스너 설정
function setupEventListeners() {
    // 검색 기능
    searchBtn.addEventListener('click', handleSearch);
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
    
    // 필터 버튼들
    filterBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const filter = this.dataset.filter;
            handleFilter(filter);
            
            // 활성 버튼 업데이트
            filterBtns.forEach(b => b.classList.remove('active'));
            this.classList.add('active');
        });
    });
    
    // 모달 닫기 - HTML에서 onclick으로 직접 호출하므로 이벤트 리스너 제거
    
    // 모달 배경 클릭으로 닫기
    feedModal.addEventListener('click', function(e) {
        if (e.target === feedModal) {
            closeFeedModal();
        }
    });
    
    jsonModal.addEventListener('click', function(e) {
        if (e.target === jsonModal) {
            closeJsonModalHandler();
        }
    });
    
    // ESC 키로 모달 닫기
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            console.log('ESC 키 눌림');
            const feedModalEl = document.getElementById('feedModal');
            const jsonModalEl = document.getElementById('jsonModal');
            
            if (feedModalEl && !feedModalEl.classList.contains('hidden')) {
                console.log('피드 모달 닫기 시도');
                closeFeedModal();
            }
            if (jsonModalEl && !jsonModalEl.classList.contains('hidden')) {
                console.log('JSON 모달 닫기 시도');
                closeJsonModalHandler();
            }
        }
    });
}

// 검색 처리
function handleSearch() {
    const query = searchInput.value.toLowerCase().trim();
    
    if (query === '') {
        filteredFeeds = [...feedsData];
    } else {
        filteredFeeds = feedsData.filter(feed => 
            feed.inputKeyword.toLowerCase().includes(query) ||
            feed.persona.toLowerCase().includes(query) ||
            feed.character.toLowerCase().includes(query) ||
            feed.title.toLowerCase().includes(query) ||
            feed.intro.toLowerCase().includes(query)
        );
    }
    
    renderFeeds();
    updateStats();
}

// 필터 처리
function handleFilter(filter) {
    if (filter === 'all') {
        filteredFeeds = [...feedsData];
    } else {
        filteredFeeds = feedsData.filter(feed => feed.character === filter);
    }
    
    renderFeeds();
    updateStats();
}

// 피드 렌더링
function renderFeeds() {
    if (filteredFeeds.length === 0) {
        feedsList.innerHTML = `
            <div class="text-center" style="padding: 40px; color: #666;">
                <p>검색 결과가 없습니다.</p>
            </div>
        `;
        return;
    }
    
    feedsList.innerHTML = filteredFeeds.map(feed => createFeedCard(feed)).join('');
}

// 피드 카드 생성
function createFeedCard(feed) {
    const createdAt = new Date(feed.createdAt.$date).toLocaleDateString('ko-KR');
    const restaurantCount = feed.sections ? feed.sections.length : 0;
    const hasThumbnail = feed.thumbnailUrl && feed.thumbnailUrl.trim() !== '';
    const displayImage = hasThumbnail ? feed.thumbnailUrl : 'https://placehold.co/600x400';
    
    return `
        <div class="feed-card" onclick="openFeedModal('${feed._id.$oid}')">
            <div class="feed-thumbnail">
                <img src="${displayImage}" alt="피드 썸네일" onerror="this.src='https://placehold.co/600x400'">
            </div>
            
            <div class="feed-content">
                <div class="feed-header">
                    <div class="feed-meta">
                        <div class="meta-item">
                            <span class="icon">🔍</span>
                            <span>${feed.inputKeyword}</span>
                        </div>
                        <div class="meta-item">
                            <span class="icon">👤</span>
                            <span>${feed.persona}</span>
                        </div>
                        <div class="meta-item">
                            <span class="icon">🦕</span>
                            <span>${feed.character}</span>
                        </div>
                        <div class="meta-item">
                            <span class="icon">📅</span>
                            <span>${createdAt}</span>
                        </div>
                    </div>
                </div>
                
                <h3 class="feed-title">${feed.title}</h3>
                <p class="feed-intro">${feed.intro}</p>
            
            ${restaurantCount > 0 ? `
                <div class="restaurants-section">
                    <div class="restaurants-title">
                        <span class="icon">🍽️</span>
                        <span>포함된 레스토랑 (${restaurantCount}개)</span>
                    </div>
                    <div class="restaurants-grid">
                        ${feed.sections.slice(0, 4).map(restaurant => createRestaurantPreview(restaurant)).join('')}
                        ${restaurantCount > 4 ? `<div class="restaurant-card text-center">+${restaurantCount - 4}개 더 보기</div>` : ''}
                    </div>
                </div>
            ` : ''}
            
            <div class="feed-actions" onclick="event.stopPropagation()">
                <button class="action-btn" onclick="viewJsonData('${feed._id.$oid}')">JSON 보기</button>
                <button class="action-btn primary" onclick="openFeedModal('${feed._id.$oid}')">상세 보기</button>
            </div>
        </div>
    `;
}

// 레스토랑 미리보기 생성
function createRestaurantPreview(restaurant) {
    const menuCount = restaurant.menus ? restaurant.menus.length : 0;
    const businessStatus = restaurant.businessHours ? 
        (restaurant.businessHours.includes('open') ? '영업중' : '영업종료') : '정보없음';
    const hasImages = restaurant.imageUrls && restaurant.imageUrls.length > 0;
    const firstImage = hasImages ? restaurant.imageUrls[0] : null;
    
    return `
        <div class="restaurant-card">
            ${firstImage ? `
                <div class="restaurant-image-preview">
                    <img src="${firstImage}" alt="${restaurant.storeName}" 
                         onerror="this.style.display='none'">
                </div>
            ` : ''}
            <div class="restaurant-info">
                <div class="restaurant-name">${restaurant.storeName}</div>
                <div class="restaurant-summary">${restaurant.summary || '요약 정보 없음'}</div>
                <div class="restaurant-address">📍 ${restaurant.address}</div>
                <div class="restaurant-hours">🕒 ${businessStatus}</div>
                ${menuCount > 0 ? `
                    <div class="menus-preview">
                        ${restaurant.menus.slice(0, 4).map(menu => 
                            `<span class="menu-tag">${menu.name}</span>`
                        ).join('')}
                        ${menuCount > 4 ? `<span class="menu-tag">+${menuCount - 4}</span>` : ''}
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

// 피드 모달 열기
function openFeedModal(feedId) {
    const feed = feedsData.find(f => f._id.$oid === feedId);
    if (!feed) return;
    
    const createdAt = new Date(feed.createdAt.$date).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    modalBody.innerHTML = `
        <div class="feed-detail">
            <div class="detail-header">
                <h2>${feed.title}</h2>
                <div class="detail-meta">
                    <div class="meta-row">
                        <strong>검색 키워드:</strong> ${feed.inputKeyword}
                    </div>
                    <div class="meta-row">
                        <strong>페르소나:</strong> ${feed.persona}
                    </div>
                    <div class="meta-row">
                        <strong>캐릭터:</strong> ${feed.character}
                    </div>
                    <div class="meta-row">
                        <strong>생성일:</strong> ${createdAt}
                    </div>
                </div>
            </div>
            
            <div class="detail-content">
                <h3>소개</h3>
                <p class="intro-text">${feed.intro}</p>
                
                ${feed.sections && feed.sections.length > 0 ? `
                    <h3>포함된 레스토랑 (${feed.sections.length}개)</h3>
                    <div class="restaurants-detail">
                        ${feed.sections.map(restaurant => createRestaurantDetail(restaurant)).join('')}
                    </div>
                ` : ''}
            </div>
        </div>
    `;
    
    feedModal.classList.remove('hidden');
}

// 레스토랑 상세 정보 생성
function createRestaurantDetail(restaurant) {
    const businessStatus = restaurant.businessHours ? 
        (restaurant.businessHours.includes('open') ? '영업중' : '영업종료') : '정보없음';
    
    return `
        <div class="restaurant-detail-card">
            <div class="restaurant-detail-header">
                <h4>${restaurant.storeName}</h4>
                <span class="business-status ${businessStatus === '영업중' ? 'open' : 'closed'}">${businessStatus}</span>
            </div>
            
            <div class="restaurant-detail-content">
                <div class="detail-section">
                    <strong>요약:</strong> ${restaurant.summary || '요약 정보 없음'}
                </div>
                
                <div class="detail-section">
                    <strong>주소:</strong> ${restaurant.address}
                </div>
                
                <div class="detail-section">
                    <strong>영업시간:</strong> ${restaurant.businessHours || '정보 없음'}
                </div>
                
                ${restaurant.description ? `
                    <div class="detail-section">
                        <strong>설명:</strong> ${restaurant.description}
                    </div>
                ` : ''}
                
                ${restaurant.menus && restaurant.menus.length > 0 ? `
                    <div class="detail-section">
                        <strong>메뉴 (${restaurant.menus.length}개):</strong>
                        <div class="menus-detail">
                            ${restaurant.menus.map(menu => `
                                <div class="menu-item">
                                    <span class="menu-name">${menu.name}</span>
                                    <span class="menu-price">${menu.price}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
                
                ${restaurant.imageUrls && restaurant.imageUrls.length > 0 ? `
                    <div class="detail-section">
                        <strong>이미지 (${restaurant.imageUrls.length}개):</strong>
                        <div class="image-gallery">
                            ${restaurant.imageUrls.map((url, index) => `
                                <div class="image-item">
                                    <img src="${url}" alt="${restaurant.storeName} - 이미지 ${index + 1}" 
                                         class="restaurant-image" 
                                         onclick="window.open('${url}', '_blank')"
                                         onerror="this.parentElement.style.display='none'">
                                    <div class="image-overlay">
                                        <span class="image-number">${index + 1}</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

// JSON 데이터 보기
function viewJsonData(feedId) {
    const feed = feedsData.find(f => f._id.$oid === feedId);
    if (!feed) return;
    
    jsonContent.textContent = JSON.stringify(feed, null, 2);
    jsonModal.classList.remove('hidden');
}

// 모달 닫기 함수들
function closeFeedModal() {
    console.log('피드 모달 닫기 시도');
    const modal = document.getElementById('feedModal');
    if (modal) {
        modal.classList.add('hidden');
        console.log('피드 모달 닫힘');
    }
}

function closeJsonModalHandler() {
    console.log('JSON 모달 닫기 시도');
    const modal = document.getElementById('jsonModal');
    if (modal) {
        modal.classList.add('hidden');
        console.log('JSON 모달 닫힘');
    }
}

// 전역 함수로 등록
window.closeFeedModal = closeFeedModal;
window.closeJsonModalHandler = closeJsonModalHandler;

// 통계 업데이트
function updateStats() {
    const totalFeeds = filteredFeeds.length;
    const totalRestaurants = filteredFeeds.reduce((sum, feed) => 
        sum + (feed.sections ? feed.sections.length : 0), 0);
    const totalMenus = filteredFeeds.reduce((sum, feed) => 
        sum + (feed.sections ? feed.sections.reduce((menuSum, section) => 
            menuSum + (section.menus ? section.menus.length : 0), 0) : 0), 0);
    
    totalFeedsEl.textContent = totalFeeds.toLocaleString();
    totalRestaurantsEl.textContent = totalRestaurants.toLocaleString();
    totalMenusEl.textContent = totalMenus.toLocaleString();
}

// 로딩 표시
function showLoading(show) {
    if (show) {
        loadingIndicator.classList.remove('hidden');
    } else {
        loadingIndicator.classList.add('hidden');
    }
}

// 에러 표시
function showError(message) {
    feedsList.innerHTML = `
        <div class="text-center" style="padding: 40px; color: #dc3545;">
            <p>❌ ${message}</p>
        </div>
    `;
}


// 샘플 데이터 (개발용)
function getSampleData() {
    return [
        {
            "_id": {
                "$oid": "68b987abd52b4eb3194528ab"
            },
            "inputKeyword": "돈까스맛집",
            "persona": "감성적이고 힙한 사람",
            "character": "챠밍 다이노",
            "title": "\"사랑의 소스가 가득한 돈까스, 그 맛집에서의 추억\"",
            "intro": "안녕하세요, 여러분! 오늘은 따뜻한 햇살이 비추는 어느 오후, 저의 마음을 사로잡은 특별한 돈까스 맛집에 대해 이야기해보려 해요. 그곳은 아담한 가게이지만, 입구에 들어서는 순간 느껴지는 고소한 향기와 함께 마치 집으로 돌아온 듯한 편안함이 가득한 곳이에요.",
            "sections": [
                {
                    "restaurantId": "68b952d48f23d69589331a61",
                    "storeName": "명동돈가스",
                    "description": "서울 중구 명동에 위치한 '명동돈가스'는 입맛을 사로잡는 맛있는 돈가스를 제공합니다.",
                    "summary": "명동에서 맛있는 돈가스!",
                    "address": "서울특별시 중구 명동3길 8",
                    "businessHours": "open\n매일 11:00 ~ 21:00",
                    "menus": [
                        {
                            "name": "로스가스",
                            "price": "14,000 원"
                        },
                        {
                            "name": "마주앙",
                            "price": "30,000 원"
                        }
                    ],
                    "imageUrls": [
                        "https://img.siksinhot.com/place/1489047383819665.jpg"
                    ],
                    "latitude": 37.564035943,
                    "longitude": 126.98358303
                }
            ],
            "createdAt": {
                "$date": "2025-09-04T12:35:55.965Z"
            },
            "thumbnailUrl": ""
        }
    ];
}

// 추가 CSS 스타일 (동적으로 추가)
const additionalStyles = `
    .feed-detail {
        max-width: 800px;
    }
    
    .detail-header {
        margin-bottom: 30px;
        padding-bottom: 20px;
        border-bottom: 2px solid #e1e5e9;
    }
    
    .detail-header h2 {
        color: #333;
        margin-bottom: 15px;
        font-size: 1.8rem;
    }
    
    .detail-meta {
        background: #f8f9fa;
        padding: 15px;
        border-radius: 8px;
    }
    
    .meta-row {
        margin-bottom: 8px;
        font-size: 0.95rem;
    }
    
    .meta-row:last-child {
        margin-bottom: 0;
    }
    
    .detail-content h3 {
        color: #333;
        margin: 30px 0 15px 0;
        font-size: 1.3rem;
        border-left: 4px solid #667eea;
        padding-left: 15px;
    }
    
    .intro-text {
        line-height: 1.8;
        color: #555;
        font-size: 1.05rem;
    }
    
    .restaurants-detail {
        display: grid;
        gap: 20px;
    }
    
    .restaurant-detail-card {
        background: #f8f9fa;
        border: 1px solid #e1e5e9;
        border-radius: 10px;
        padding: 20px;
        transition: all 0.3s ease;
    }
    
    .restaurant-detail-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
    
    .restaurant-detail-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        padding-bottom: 10px;
        border-bottom: 1px solid #e1e5e9;
    }
    
    .restaurant-detail-header h4 {
        color: #333;
        font-size: 1.2rem;
        margin: 0;
    }
    
    .business-status {
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 0.85rem;
        font-weight: bold;
    }
    
    .business-status.open {
        background: #d4edda;
        color: #155724;
    }
    
    .business-status.closed {
        background: #f8d7da;
        color: #721c24;
    }
    
    .detail-section {
        margin-bottom: 15px;
        font-size: 0.95rem;
        line-height: 1.6;
    }
    
    .detail-section:last-child {
        margin-bottom: 0;
    }
    
    .menus-detail {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 8px;
        margin-top: 10px;
        max-height: 200px;
        overflow-y: auto;
        padding: 5px;
    }
    
    .menu-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: white;
        padding: 8px 12px;
        border-radius: 6px;
        border: 1px solid #e1e5e9;
    }
    
    .menu-name {
        font-weight: 500;
        color: #333;
    }
    
    .menu-price {
        color: #667eea;
        font-weight: bold;
    }
    
    .image-gallery {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
        gap: 15px;
        margin-top: 10px;
    }
    
    .image-item {
        position: relative;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        transition: all 0.3s ease;
    }
    
    .image-item:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
    
    .restaurant-image {
        width: 100%;
        height: 140px;
        object-fit: cover;
        cursor: pointer;
        transition: transform 0.3s ease;
    }
    
    .restaurant-image:hover {
        transform: scale(1.05);
    }
    
    .image-overlay {
        position: absolute;
        top: 8px;
        right: 8px;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        padding: 4px 8px;
        border-radius: 12px;
        font-size: 0.8rem;
        font-weight: bold;
    }
    
    .image-number {
        font-size: 0.75rem;
    }
`;

// 스타일 추가
const styleSheet = document.createElement('style');
styleSheet.textContent = additionalStyles;
document.head.appendChild(styleSheet);
