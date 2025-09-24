document.addEventListener('DOMContentLoaded', () => {

    const migrateEventLog = () => {
        const oldLogEntry = localStorage.getItem('lastMovieAddedLog');
        const newLogExists = localStorage.getItem('eventLog');
        if (oldLogEntry && !newLogExists) {
            localStorage.setItem('eventLog', JSON.stringify([oldLogEntry]));
            localStorage.removeItem('lastMovieAddedLog');
        }
    };
    migrateEventLog();
    const movieForm = document.getElementById('movie-form');
    const titleInput = document.getElementById('title-input');
    const clearTitleBtn = document.getElementById('clear-title-btn');
    const yearInput = document.getElementById('year-input');
    const starInputContainer = document.getElementById('star-input');
    const ratingValueDisplay = document.getElementById('rating-value-display');
    const ratingTextDisplay = document.getElementById('rating-text-display');
    const movieList = document.getElementById('movie-list');
    const sortTitleBtn = document.getElementById('sort-title-btn');
    const sortYearBtn = document.getElementById('sort-year-btn');
    const sortRatingBtn = document.getElementById('sort-rating-btn');
    const sortControls = document.querySelector('.sort-controls');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const searchContainer = document.getElementById('search-container');
    const paginationControls = document.getElementById('pagination-controls');
    const mainContainer = document.querySelector('.container');

    const viewControls = document.querySelector('.view-controls');

    const hiddenMenuTrigger = document.getElementById('hidden-menu-trigger');
    const hiddenMenu = document.getElementById('hidden-menu');
    const closeHiddenMenu = document.getElementById('close-hidden-menu');
    const hiddenMovieList = document.getElementById('hidden-movie-list');
    const totalMoviesSpan = document.getElementById('total-movies');
    const averageRatingSpan = document.getElementById('average-rating');
    const exportDataBtn = document.getElementById('export-data-btn');
    const deleteAllBtn = document.getElementById('delete-all-btn');
    const secretImportZone = document.getElementById('secret-import-zone');

    const reviewModal = document.getElementById('review-modal');
    const reviewModalTitle = document.getElementById('review-modal-title');
    const closeReviewModalBtn = document.getElementById('close-review-modal');
    const reviewDisplayContainer = document.getElementById('review-display-container');
    const reviewTitleInput = document.getElementById('review-title-input');
    const reviewTextarea = document.getElementById('review-textarea');
    const saveReviewBtn = document.getElementById('save-review-btn');

    const rateMovieModal = document.getElementById('rate-movie-modal');
    const closeRateMovieModal = document.getElementById('close-rate-movie-modal');
    const rateMovieModalTitle = document.getElementById('rate-movie-modal-title');
    const rateMovieYearInput = document.getElementById('rate-movie-year-input');
    const rateMovieStarInput = document.getElementById('rate-movie-star-input');
    const rateMovieRatingDisplay = document.getElementById('rate-movie-rating-value-display');
    const rateMovieTextDisplay = document.getElementById('rate-movie-rating-text-display');
    const saveRatingBtn = document.getElementById('save-rating-btn');
    const rateLaterBtn = document.getElementById('rate-later-btn');

    const eventLogModal = document.getElementById('event-log-modal');
    const closeEventLogModal = document.getElementById('close-event-log-modal');
    const eventLogDisplay = document.getElementById('event-log-display');
    const secretLogZone = document.getElementById('secret-log-zone');

    let movies = JSON.parse(localStorage.getItem('movies')) || [];
    let watchlist = JSON.parse(localStorage.getItem('watchlist')) || [];
    let currentRating = 0;
    let rateMovieModalRating = 0;
    let currentView = 'watched';
    const moviesPerPage = 10;
    let currentPage = 1;
    let currentSortFunction = () => {};
    const MAX_LOG_ENTRIES = 10;

    const getAvatarLetter = title => title ? title.charAt(0).toUpperCase() : '';
    const saveMovies = () => localStorage.setItem('movies', JSON.stringify(movies));
    const saveWatchlist = () => localStorage.setItem('watchlist', JSON.stringify(watchlist));

    const ratingDescriptions = {
        1: 'Хуже некуда',
        2: 'Ужасно',
        3: 'Плохо',
        4: 'Слабо',
        5: 'Средне',
        6: 'Выше среднего',
        7: 'Хорошо',
        8: 'Отлично',
        9: 'Великолепно',
        10: 'Шедевр'
    };

    const createStarsHTML = rating => {
        let stars = '';
        const filled = Math.round(rating);
        for (let i = 1; i <= 10; i++) {
            stars += `<span class="star ${i <= filled ? 'filled' : 'empty'}">★</span>`;
        }
        return stars;
    };

    const createInteractiveStars = (container, valueDisplay, textDisplay, initial, onChange) => {
        container.innerHTML = '';
        container.dataset.rating = initial;
        valueDisplay.textContent = initial;
        textDisplay.textContent = ratingDescriptions[initial] || '';


        for (let i = 10; i >= 1; i--) {
            const star = document.createElement('span');
            star.className = 'star';
            star.textContent = '★';
            star.dataset.value = i;
            container.appendChild(star);
        }

        const stars = container.querySelectorAll('.star');
        const update = val => {
            stars.forEach(s => s.classList.toggle('selected', +s.dataset.value <= val));
            valueDisplay.textContent = val;
            textDisplay.textContent = ratingDescriptions[val] || '';
        };

        stars.forEach(s => {
            s.addEventListener('click', () => {
                const v = +s.dataset.value;
                container.dataset.rating = v;
                onChange(v);
                update(v);
            });
            s.addEventListener('mouseover', () => update(+s.dataset.value));
        });
        container.addEventListener('mouseout', () => update(+container.dataset.rating || 0));
        update(initial);
    };

    const renderPaginationControls = total => {
        paginationControls.innerHTML = '';
        const pages = Math.ceil(total / moviesPerPage);
        if (pages <= 1) { paginationControls.style.display = 'none'; return; }
        paginationControls.style.display = 'flex';

        const btn = (txt, p, disabled, active) => {
            const b = document.createElement('button');
            b.textContent = txt;
            b.className = 'pagination-button' + (active ? ' active' : '');
            b.disabled = disabled;
            b.onclick = () => {
                currentPage = p;
                const list = currentView === 'watched' ? movies : watchlist;
                renderList(list);
                mainContainer.scrollIntoView({ behavior: 'smooth' });
            };
            return b;
        };

        paginationControls.appendChild(btn('←', currentPage - 1, currentPage === 1, false));
        for (let i = 1; i <= pages; i++) paginationControls.appendChild(btn(i, i, false, i === currentPage));
        paginationControls.appendChild(btn('→', currentPage + 1, currentPage === pages, false));
    };

    const renderList = list => {
        const posters = JSON.parse(localStorage.getItem('moviePosters')) || {};

        movieList.innerHTML = '';
        const start = (currentPage - 1) * moviesPerPage;
        const slice = list.slice(start, start + moviesPerPage);
        if (!slice.length && currentPage > 1) {
            currentPage--;
            return renderList(list);
        }

        slice.forEach(item => {
            const isWatched = currentView === 'watched';
            const arr = isWatched ? movies : watchlist;
            const idx = arr.findIndex(m => m.title === item.title && m.year === item.year && m.rating === item.rating);
            
            const movieIdentifier = `${item.title.toLowerCase()}-${item.year}`;
            const posterUrl = posters[movieIdentifier];

            const avatar = `<div class='movie-poster movie-poster-fallback'>${getAvatarLetter(item.title)}</div>`;
            const poster = posterUrl ?
                `<img src="${posterUrl}" class="movie-poster" onerror="this.onerror=null;this.outerHTML=\`${avatar}\`">` :
                avatar;

            const yearHTML = isWatched && item.year ? `<div class="movie-year">${item.year}</div>` : '';
            const ratingHTML = isWatched && item.rating > 0 ?
                `<div class="movie-rating-container">
                       <div class="movie-rating-display">${createStarsHTML(item.rating)}</div>
                       <span class="movie-rating-value">${item.rating}</span>
                   </div>` :
                '';
            const reviewHTML = (() => {
                if (!isWatched) return '';
                const t = item.reviewTitle?.trim();
                const r = item.review?.trim();
                if (!t && !r) return '';
                const showText = r && (!t || t.length <= 80);
                return `<div class="movie-review-preview">
                            <h4 class="review-preview-section-title">Рецензия</h4>
                            ${t?`<div class="review-preview-subtitle">«${t}»</div>`:''}
                            ${showText?`<p class="review-preview-text">${r}</p>`:''}
                        </div>`;
            })();

            const actions = isWatched ?
                `<button class="review-btn">📝</button>
                   <button class="edit-btn">✏️</button>
                   <button class="delete-btn">❌</button>` :
                `<button class="move-to-watched-btn">✔️</button>
                   <button class="delete-btn">❌</button>`;

            const div = document.createElement('div');
            div.className = 'movie-item';
            div.dataset.index = idx;
            div.innerHTML = `
                ${poster}
                <div class="movie-info">
                  <div class="movie-info-main">
                    <div class="movie-title">${item.title}</div>
                    ${yearHTML}
                    ${ratingHTML}
                  </div>
                  ${reviewHTML}
                </div>
                <div class="movie-actions">${actions}</div>
            `;
            movieList.appendChild(div);
        });

        renderPaginationControls(list.length);
    };


    const showToast = (msg, type = 'success', dur = 1900) => {
        const c = document.getElementById('toast-container');
        const t = document.createElement('div');
        t.className = `toast ${type}`;
        t.innerHTML = `<span>${msg}</span><button class="toast-close">&times;</button>`;
        c.appendChild(t);
        requestAnimationFrame(() => t.classList.add('show'));
        const tm = setTimeout(() => hideToast(t), dur);
        t.querySelector('.toast-close').onclick = () => { clearTimeout(tm); hideToast(t); };
    };
    const hideToast = t => {
        t.classList.remove('show');
        t.addEventListener('transitionend', () => t.remove(), { once: true });
    };

    const setupModal = (modal, cls, closeSel, onOpen, onClose, outsideClose = false) => {
        const btn = modal.querySelector(closeSel);
        btn.addEventListener('click', onClose);
        if (outsideClose) {
            modal.addEventListener('click', e => {
                if (e.target === modal) onClose();
            });
        }
        return {
            open: onOpen,
            close: onClose
        };
    };

    const hiddenMenuInterface = setupModal(
        hiddenMenu, 'active', '#close-hidden-menu',
        () => {
            updateHiddenMenuStats();
            renderHiddenMovieList();
            hiddenMenu.classList.add('active');
            document.body.style.overflow = 'hidden';
        },
        () => {
            hiddenMenu.classList.remove('active');
            document.body.style.overflow = '';
        },
        true
    );

    const reviewModalInterface = setupModal(
        reviewModal, 'active', '#close-review-modal',
        idx => {
            const m = movies[idx];
            reviewModalTitle.textContent = `Рецензия для "${m.title}"`;
            reviewModal.dataset.index = idx;
            let html = '';
            if (m.reviewTitle) html += `<h4>${m.reviewTitle}</h4>`;
            if (m.review) html += `<p>${m.review.replace(/\n/g,'<br>')}</p>`;
            if (!html) html = '<p>Нажмите, чтобы добавить рецензию...</p>';
            reviewDisplayContainer.innerHTML = html;
            reviewTitleInput.style.display = 'none';
            reviewTextarea.style.display = 'none';
            saveReviewBtn.style.display = 'none';
            reviewDisplayContainer.style.display = 'block';
            reviewModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        },
        () => {
            reviewModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        },
        false
    );

    const rateMovieInterface = setupModal(
        rateMovieModal, 'active', '#close-rate-movie-modal',
        idx => {
            const m = watchlist[idx];
            rateMovieModalTitle.textContent = `Оценить "${m.title}"`;
            rateMovieModal.dataset.index = idx;
            rateMovieYearInput.value = '';
            createInteractiveStars(rateMovieStarInput, rateMovieRatingDisplay, rateMovieTextDisplay, 0, v => rateMovieModalRating = v);
            rateMovieModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        },
        () => {
            rateMovieModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        },
        false
    );

    const updateHiddenMenuStats = () => {
        const rated = movies.filter(m => m.rating > 0);
        totalMoviesSpan.textContent = movies.length;
        averageRatingSpan.textContent = rated.length ?
            (rated.reduce((s, m) => s + m.rating, 0) / rated.length).toFixed(1) :
            '0.0';
    };
    const renderHiddenMovieList = () => {
        if (!movies.length) {
            hiddenMovieList.innerHTML = '<p style="text-align:center;color:var(--text-secondary)">Список пуст.</p>';
            return;
        }
        hiddenMovieList.innerHTML = movies
            .slice().sort((a, b) => b.rating - a.rating)
            .map(m => {
                const letDiv = `<div class='hidden-movie-poster'>${getAvatarLetter(m.title)}</div>`;
                const img = m.posterUrl ?
                    `<img src="${m.posterUrl}" class="hidden-movie-poster" onerror="this.outerHTML=\`${letDiv}\`">` :
                    letDiv;
                const rate = m.rating > 0 ? `★ ${m.rating}/10` : 'Без оценки';
                return `<div class="hidden-movie-item">
                            ${img}
                            <div class="hidden-movie-info">
                              <div class="hidden-movie-title">${m.title}</div>
                              <div class="hidden-movie-year">${m.year||''}</div>
                              <div class="hidden-movie-rating">${rate}</div>
                            </div>
                        </div>`;
            }).join('');
    };

    const exportDataAsText = () => {
        if (!movies.length) { showToast('Список пуст, нечего экспортировать.', 'error'); return; }
        const posters = JSON.parse(localStorage.getItem('moviePosters')) || {};
        const txt = movies.map(m => {
            let e = `${m.title} (${m.year || 'год не указан'}) - Оценка: ${m.rating || 0}/10`;
            
            const movieIdentifier = `${m.title.toLowerCase()}-${m.year}`;
            const posterUrl = posters[movieIdentifier];

            if (posterUrl) e += `\nПостер: ${posterUrl}`;
            if (m.reviewTitle) e += `\nЗаголовок рецензии: ${m.reviewTitle}`;
            if (m.review) e += `\nРецензия: ${m.review}`;
            return e;
        }).join('\n\n');
        const blob = new Blob([txt], { type: 'text/plain' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'list_of_movies.txt';
        a.click();
        URL.revokeObjectURL(a.href);
        showToast('Список фильмов скачан!', 'success');
    };

    const moveFromWatchlistToWatched = (i, y, r) => {
        const mv = watchlist[i];
        watchlist.splice(i, 1);
        movies.push({...mv, year: y, rating: r, review: '', reviewTitle: '' });

        let eventLog = JSON.parse(localStorage.getItem('eventLog')) || [];
        const logYear = y ? ` (${y})` : '';
        const newLogEntry = `Фильм "${mv.title}"${logYear} был добавлен: ${new Date().toLocaleString('ru-RU')}`;
        eventLog.unshift(newLogEntry);

        if (eventLog.length > MAX_LOG_ENTRIES) {
            eventLog = eventLog.slice(0, MAX_LOG_ENTRIES);
        }
        localStorage.setItem('eventLog', JSON.stringify(eventLog));

        saveWatchlist();
        saveMovies();
        renderList(watchlist);
        rateMovieInterface.close();
    };

    const handleTitleCapitalization = (event) => {
        const input = event.target;
        const value = input.value;
        const selectionStart = input.selectionStart;
        const selectionEnd = input.selectionEnd;

        let newValue = value;

        if (newValue.length > 0) {
            newValue = newValue.charAt(0).toUpperCase() + newValue.slice(1);
        }

        newValue = newValue.replace(/(\.\s*)([a-zа-яё])/g, (match, separator, letter) => {
            return separator + letter.toUpperCase();
        });

        if (newValue !== value) {
            input.value = newValue;
            input.setSelectionRange(selectionStart, selectionEnd);
        }
    };

    const addMovie = e => {
        e.preventDefault();
        const t = titleInput.value.trim();
        if (currentView === 'watched') {
            const y = yearInput.value;
            if (t && y && currentRating > 0) {
                movies.push({ title: t, year: +y, rating: currentRating, review: '', reviewTitle: '' });

                if (typeof currentSortFunction === 'function') {
                    movies.sort(currentSortFunction);
                }

                saveMovies();

                let eventLog = JSON.parse(localStorage.getItem('eventLog')) || [];
                const newLogEntry = `Фильм "${t}" (${y}) был добавлен: ${new Date().toLocaleString('ru-RU')}`;
                eventLog.unshift(newLogEntry);

                if (eventLog.length > MAX_LOG_ENTRIES) {
                    eventLog = eventLog.slice(0, MAX_LOG_ENTRIES);
                }
                localStorage.setItem('eventLog', JSON.stringify(eventLog));

                currentPage = 1;
                renderList(movies);
                showToast('Фильм добавлен!', 'success');
            } else {
                const miss = [!t && 'название', !y && 'год', currentRating <= 0 && 'оценку'].filter(Boolean);
                showToast(`Пожалуйста заполните: ${miss.join(', ')}`, 'error');
                return;
            }
        } else {
            if (t) {
                watchlist.push({ title: t, year: 0 });
                saveWatchlist();
                currentPage = Math.ceil(watchlist.length / moviesPerPage);
                renderList(watchlist);
                showToast('Добавлено в "Хочу посмотреть"!', 'success');
            } else {
                showToast('Пожалуйста заполните: название', 'error');
                return;
            }
        }
        movieForm.reset();
        clearTitleBtn.classList.remove('visible');
        createInteractiveStars(starInputContainer, ratingValueDisplay, ratingTextDisplay, 0, v => currentRating = v);
    };

    movieForm.addEventListener('submit', addMovie);
    titleInput.addEventListener('input', () => clearTitleBtn.classList.toggle('visible', titleInput.value.length > 0));
    titleInput.addEventListener('input', handleTitleCapitalization);
    clearTitleBtn.addEventListener('click', () => {
        titleInput.value = '';
        clearTitleBtn.classList.remove('visible');
        titleInput.focus();
    });

    movieList.addEventListener('click', e => {
        const t = e.target;
        const item = t.closest('.movie-item');
        if (!item) return;
        const idx = +item.dataset.index;

        if (t.classList.contains('delete-btn')) {
            const arr = currentView === 'watched' ? movies : watchlist;
            const saveFn = currentView === 'watched' ? saveMovies : saveWatchlist;
            item.classList.add('fade-out');
            item.addEventListener('animationend', () => {
                arr.splice(idx, 1);
                saveFn();
                const term = searchInput.value.toLowerCase();
                const filtered = arr.filter(m => m.title.toLowerCase().includes(term));
                renderList(filtered);
                showToast('Фильм удалён.', 'success');
            }, { once: true });
        }

        if (t.classList.contains('move-to-watched-btn')) rateMovieInterface.open(idx);

        if (t.classList.contains('review-btn')) reviewModalInterface.open(idx);

        if (t.classList.contains('edit-btn')) {
            const m = movies[idx];
            const posters = JSON.parse(localStorage.getItem('moviePosters')) || {};
            const movieIdentifier = `${m.title.toLowerCase()}-${m.year}`;
            const posterUrl = posters[movieIdentifier] || '';

            const avatar = `<div class='movie-poster movie-poster-fallback'>${getAvatarLetter(m.title)}</div>`;
            const img = posterUrl ?
                `<img src="${posterUrl}" class="movie-poster" onerror="this.onerror=null;this.outerHTML=\`${avatar}\`">` :
                avatar;

            item.innerHTML = `
                <div class="movie-item-edit-container">
                  ${img}
                  <div class="movie-item-edit-fields">
                    <input type="text" class="edit-title-input" value="${m.title}" autocomplete="off">
                    <input type="number" class="edit-year-input" placeholder="Год" value="${m.year||''}">
                    <input type="url" class="edit-poster-input" placeholder="URL постера" value="${posterUrl}">
                    <div class="edit-rating-wrapper">
                        <div class="rating-text-display-container">
                            <span class="rating-text-display"></span>
                        </div>
                        <div class="star-rating-input-container">
                            <div class="star-input"></div>
                            <span class="rating-value-display"></span>
                        </div>
                    </div>
                  </div>
                </div>
                <div class="movie-actions">
                  <button class="save-btn">✔️</button>
                </div>`;
            const editStars = item.querySelector('.star-input');
            const editVal = item.querySelector('.rating-value-display');
            const editText = item.querySelector('.rating-text-display');
            createInteractiveStars(editStars, editVal, editText, m.rating, v => editStars.dataset.rating = v);
            item.querySelector('.edit-title-input').focus();
        }

        if (t.classList.contains('save-btn')) {
            const old = {...movies[idx] };
            const newTitle = item.querySelector('.edit-title-input').value.trim();
            const newYear = item.querySelector('.edit-year-input').value;
            const newRating = +item.querySelector('.star-input').dataset.rating;
            const newPoster = item.querySelector('.edit-poster-input').value.trim();

            if (!newTitle) {
                showToast('Название не может быть пустым!', 'error');
                return;
            }
            
            let posters = JSON.parse(localStorage.getItem('moviePosters')) || {};
            const oldIdentifier = `${old.title.toLowerCase()}-${old.year}`;
            const newIdentifier = `${newTitle.toLowerCase()}-${newYear}`;

            if (oldIdentifier !== newIdentifier) {
                delete posters[oldIdentifier];
            }

            if (newPoster) {
                posters[newIdentifier] = newPoster;
            } else {
                delete posters[newIdentifier];
            }
            localStorage.setItem('moviePosters', JSON.stringify(posters));
            
            const updated = {
                ...old,
                title: newTitle,
                year: newYear ? +newYear : 0,
                rating: newRating || 0,
            };
            const changed = (
                old.title !== updated.title ||
                old.year !== updated.year ||
                old.rating !== updated.rating
            );
            movies[idx] = updated;
            saveMovies();
            const list = movies.filter(m => m.title.toLowerCase().includes(searchInput.value.toLowerCase()));
            renderList(list);
            if (changed || newPoster) showToast('Изменения сохранены!', 'success');
        }
    });

    const applySortAndRender = (sortFn, list) => {
        currentSortFunction = sortFn;
        list.sort(currentSortFunction);
        currentPage = 1;
        const term = searchInput.value.toLowerCase();
        renderList(list.filter(m => m.title.toLowerCase().includes(term)));
    };

    sortTitleBtn.addEventListener('click', () => {
        const arr = currentView === 'watched' ? movies : watchlist;
        applySortAndRender((a, b) => a.title.localeCompare(b.title, 'ru'), arr);
    });

    sortYearBtn.addEventListener('click', () => {
        const arr = currentView === 'watched' ? movies : watchlist;
        applySortAndRender((a, b) => (b.year || 0) - (a.year || 0), arr);
    });

    sortRatingBtn.addEventListener('click', () => {
        if (currentView === 'watched') {
            applySortAndRender((a, b) => (b.rating || 0) - (a.rating || 0), movies);
        } else {
            showToast('Сортировка по рейтингу доступна только для просмотренных', 'error');
        }
    });

    searchInput.addEventListener('input', () => {
        const term = searchInput.value.toLowerCase();
        clearSearchBtn.classList.toggle('visible', term.length > 0);
        currentPage = 1;
        const arr = currentView === 'watched' ? movies : watchlist;
        renderList(arr.filter(m => m.title.toLowerCase().includes(term)));
    });
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchInput.dispatchEvent(new Event('input'));
        searchInput.focus();
    });

    const watchedBtn = document.getElementById('show-watched-btn');
    const watchlistBtn = document.getElementById('show-watchlist-btn');
    const ratingInputWrapper = document.getElementById('rating-input-wrapper');

    function updateView(view) {
        movieForm.reset();
        clearTitleBtn.classList.remove('visible');
        createInteractiveStars(starInputContainer, ratingValueDisplay, ratingTextDisplay, 0, v => currentRating = v);

        currentPage = 1;
        currentView = view;
        const term = searchInput.value.toLowerCase();

        if (view === 'watched') {
            watchedBtn.classList.add('active');
            watchlistBtn.classList.remove('active');
            movieForm.classList.remove('watchlist-mode');

            sortControls.style.display = 'flex';
            searchContainer.style.display = 'block';

            renderList(movies.filter(m => m.title.toLowerCase().includes(term)));
        } else {
            watchlistBtn.classList.add('active');
            watchedBtn.classList.remove('active');
            movieForm.classList.add('watchlist-mode');

            sortControls.style.display = 'none';
            searchContainer.style.display = 'none';

            searchInput.value = '';
            clearSearchBtn.classList.remove('visible');

            renderList(watchlist);
        }
    }

    watchedBtn.addEventListener('click', () => updateView('watched'));
    watchlistBtn.addEventListener('click', () => updateView('watchlist'));

    hiddenMenuTrigger.addEventListener('click', hiddenMenuInterface.open);
    exportDataBtn.addEventListener('click', exportDataAsText);
    deleteAllBtn.addEventListener('click', () => {
        if (confirm('Вы действительно хотите удалить весь список просмотренных фильмов?')) {
            movies = [];
            saveMovies();
            localStorage.removeItem('moviePosters');
            updateHiddenMenuStats();
            renderHiddenMovieList();
            updateView('watched');
            showToast('Список очищен.', 'success');
        }
    });

    secretImportZone.addEventListener('click', () => {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.accept = '.txt';
        inp.onchange = evt => {
            const file = evt.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    const content = e.target.result;
                    const lines = content.split('\n');
                    const imported = [];
                    let posters = JSON.parse(localStorage.getItem('moviePosters')) || {};
                    let currentMovie = null;

                    const finalizeCurrentMovie = () => {
                        if (currentMovie) {
                            imported.push(currentMovie);
                        }
                        currentMovie = null;
                    };

                    lines.forEach(line => {
                        const trimmedLine = line.trim();

                        if (trimmedLine === '') {
                            finalizeCurrentMovie();
                            return;
                        }

                        const ratedMatch = trimmedLine.match(/^(.*?) \((\d{4})\) - Оценка: (\d{1,2})\/10$/);
                        if (ratedMatch) {
                            finalizeCurrentMovie();
                            currentMovie = {
                                title: ratedMatch[1].trim(),
                                year: +ratedMatch[2],
                                rating: +ratedMatch[3],
                                review: '',
                                reviewTitle: ''
                            };
                            return;
                        }

                        const simpleMatch = trimmedLine.match(/^(.*?) (\d{4})$/);
                        if (simpleMatch) {
                            finalizeCurrentMovie();
                            currentMovie = {
                                title: simpleMatch[1].trim(),
                                year: +simpleMatch[2],
                                rating: 0,
                                review: '',
                                reviewTitle: ''
                            };
                            return;
                        }
                        
                        const posterMatch = trimmedLine.match(/^Постер: (.*)/);
                        if (posterMatch && currentMovie && currentMovie.year) {
                            const movieIdentifier = `${currentMovie.title.toLowerCase()}-${currentMovie.year}`;
                            posters[movieIdentifier] = posterMatch[1].trim();
                            return;
                        }

                        const reviewTitleMatch = trimmedLine.match(/^Заголовок рецензии: (.*)/);
                        if (reviewTitleMatch && currentMovie) {
                            currentMovie.reviewTitle = reviewTitleMatch[1].trim();
                            return;
                        }

                        const reviewTextMatch = trimmedLine.match(/^Рецензия: (.*)/);
                        if (reviewTextMatch && currentMovie) {
                            currentMovie.review = reviewTextMatch[1].trim();
                            return;
                        }

                        if (currentMovie && (currentMovie.review || currentMovie.reviewTitle)) {
                            currentMovie.review = (currentMovie.review ? currentMovie.review + '\n' : '') + trimmedLine;
                        }
                    });

                    finalizeCurrentMovie();

                    if (imported.length === 0) {
                        showToast('Не найдено фильмов в файле или формат неверный.', 'error');
                        return;
                    }

                    const newMovies = imported.filter(importedMovie =>
                        !movies.some(existingMovie =>
                            existingMovie.title.toLowerCase() === importedMovie.title.toLowerCase() &&
                            existingMovie.year === importedMovie.year
                        )
                    );

                    if (newMovies.length > 0) {
                        movies = movies.concat(newMovies);
                        saveMovies();
                        localStorage.setItem('moviePosters', JSON.stringify(posters));
                        updateView('watched');
                        showToast(`Импортировано ${newMovies.length} новых фильмов!`, 'success');
                    } else {
                        localStorage.setItem('moviePosters', JSON.stringify(posters));
                        updateView('watched');
                        showToast('Новых фильмов не обнаружено.', 'info');
                    }

                } catch (error) {
                    console.error("Ошибка импорта:", error);
                    showToast('Ошибка при чтении файла.', 'error');
                }
            };
            reader.readAsText(file);
        };
        inp.click();
    });

    saveReviewBtn.addEventListener('click', () => {
        const idx = +reviewModal.dataset.index;
        if (isNaN(idx)) return;
        movies[idx].reviewTitle = reviewTitleInput.value.trim();
        movies[idx].review = reviewTextarea.value.trim();
        saveMovies();
        let html = '';
        if (movies[idx].reviewTitle) html += `<h4>${movies[idx].reviewTitle}</h4>`;
        if (movies[idx].review) html += `<p>${movies[idx].review.replace(/\n/g,'<br>')}</p>`;
        if (!html) html = '<p>Нажмите, чтобы добавить рецензию...</p>';
        reviewDisplayContainer.innerHTML = html;
        reviewTitleInput.style.display = 'none';
        reviewTextarea.style.display = 'none';
        saveReviewBtn.style.display = 'none';
        reviewDisplayContainer.style.display = 'block';
        renderList(movies.filter(m => m.title.toLowerCase().includes(searchInput.value.toLowerCase())));
        showToast('Рецензия сохранена!', 'success');
    });

    reviewDisplayContainer.addEventListener('click', () => {
        const idx = +reviewModal.dataset.index;
        if (isNaN(idx)) return;
        reviewTitleInput.value = movies[idx].reviewTitle || '';
        reviewTextarea.value = movies[idx].review || '';
        reviewDisplayContainer.style.display = 'none';
        reviewTitleInput.style.display = 'block';
        reviewTextarea.style.display = 'block';
        saveReviewBtn.style.display = 'block';
        reviewTitleInput.focus();
    });

    saveRatingBtn.addEventListener('click', () => {
        const idx = +rateMovieModal.dataset.index;
        const y = rateMovieYearInput.value;
        if (isNaN(idx) || !y || rateMovieModalRating === 0) {
            showToast('Укажите год и оценку.', 'error');
            return;
        }
        moveFromWatchlistToWatched(idx, +y, rateMovieModalRating);
        showToast('Фильм оценён и перемещён!', 'success');
    });
    rateLaterBtn.addEventListener('click', () => {
        const idx = +rateMovieModal.dataset.index;
        if (isNaN(idx)) return;
        moveFromWatchlistToWatched(idx, 0, 0);
        showToast('Перемещено. Можете оценить позже.', 'success');
    });

    const eventLogInterface = setupModal(
        eventLogModal, 'active', '#close-event-log-modal',
        () => {
            const eventLog = JSON.parse(localStorage.getItem('eventLog')) || [];
            if (eventLog.length > 0) {
                eventLogDisplay.innerHTML = eventLog.map(entry => `<p>${entry}</p>`).join('');
            } else {
                eventLogDisplay.innerHTML = `<p>Событий еще не было.</p>`;
            }
            eventLogModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        },
        () => {
            eventLogModal.classList.remove('active');
            document.body.style.overflow = 'auto';
        },
        true
    );

    secretLogZone.addEventListener('click', eventLogInterface.open);

    document.addEventListener('keydown', e => {
        if (e.ctrlKey && (e.key === 'h' || e.key === 'р')) {
            e.preventDefault();
            hiddenMenu.classList.contains('active') ?
                hiddenMenuInterface.close() :
                hiddenMenuInterface.open();
        }
        if (e.key === 'Escape') {
            if (reviewModal.classList.contains('active')) reviewModalInterface.close();
            else if (hiddenMenu.classList.contains('active')) hiddenMenuInterface.close();
            else if (rateMovieModal.classList.contains('active')) rateMovieInterface.close();
            else if (eventLogModal.classList.contains('active')) eventLogInterface.close();
        }
    });

    createInteractiveStars(starInputContainer, ratingValueDisplay, ratingTextDisplay, 0, v => currentRating = v);
    updateView('watched');
});