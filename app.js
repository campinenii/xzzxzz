/**
 * Council Activity Visualization App
 * Visualizes local council member activity using a treemap layout
 */

(function() {
    'use strict';

    // Romanian month names
    const MONTH_NAMES = [
        '', 'Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
        'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'
    ];

    // Month colors (accent)
    const MONTH_COLORS = {
        1: '#3B82F6', 2: '#10B981', 3: '#8B5CF6', 4: '#F59E0B',
        5: '#6366F1', 6: '#EF4444', 7: '#F97316', 8: '#EC4899',
        9: '#06B6D4', 10: '#84CC16', 11: '#78716C', 12: '#64748B'
    };

    // State
    let currentYear = '2025';

    // DOM elements
    const gridContainer = document.getElementById('gridContainer');
    const proposalModal = document.getElementById('proposalModal');
    const modalBackdrop = document.getElementById('modalBackdrop');
    const modalTitle = document.getElementById('modalTitle');
    const modalCount = document.getElementById('modalCount');
    const modalBody = document.getElementById('modalBody');
    const modalClose = document.getElementById('modalClose');
    const infoModal = document.getElementById('infoModal');
    const infoBtn = document.getElementById('infoBtn');
    const infoBackdrop = document.getElementById('infoBackdrop');
    const infoClose = document.getElementById('infoClose');
    const yearTabs = document.querySelectorAll('.year-tab');
    const inactiveSection = document.getElementById('inactiveSection');
    const inactiveYear = document.getElementById('inactiveYear');
    const inactiveList = document.getElementById('inactiveList');

    // ========== COUNCIL MEMBERS LOGIC ==========

    /**
     * Get council members who have no initiatives for a given year
     * Uses the appropriate council list based on the year
     */
    function getInactiveMembers(year) {
        const yearNum = parseInt(year);
        const yearData = PROPOSAL_DATA[year] || {};
        const activeMembers = new Set(Object.keys(yearData));

        // Get the correct council list for this year
        const councilMembers = getCouncilMembersForYear(yearNum);

        // Filter to those who are not active this year
        return councilMembers.filter(member => !activeMembers.has(member))
            .sort((a, b) => a.localeCompare(b, 'ro'));
    }

    /**
     * Get display label for a period
     */
    function getPeriodLabel(period) {
        if (period === '2024_early') return '2024 (Ian-Oct)';
        if (period === '2024_late') return '2024 (Nov-Dec)';
        return period;
    }

    /**
     * Update the inactive members section
     */
    function updateInactiveSection(period) {
        const inactive = getInactiveMembers(period);

        inactiveYear.textContent = getPeriodLabel(period);

        if (inactive.length === 0) {
            inactiveSection.classList.add('inactive-section--empty');
            inactiveList.innerHTML = '';
        } else {
            inactiveSection.classList.remove('inactive-section--empty');
            inactiveList.innerHTML = inactive
                .map(name => {
                    const party = getPartyForProposer(name, period);
                    return `<span class="inactive-member" data-party="${party}" title="${party}">${escapeHtml(name)}</span>`;
                })
                .join('');
        }
    }

    // ========== TREEMAP ALGORITHM (Squarified) ==========

    /**
     * Squarified treemap - attempt to create squares, fills 100% of space
     */
    function treemap(items, rect) {
        const results = [];

        if (items.length === 0) return results;
        if (items.length === 1) {
            results.push({ ...items[0], rect: { ...rect } });
            return results;
        }

        // Calculate total value
        const total = items.reduce((sum, item) => sum + item.value, 0);
        if (total === 0) return results;

        // Normalize values to sum to rect area
        const area = rect.width * rect.height;
        const normalized = items.map(item => ({
            ...item,
            normalizedValue: (item.value / total) * area
        }));

        // Use squarified algorithm
        squarify(normalized, [], rect, results);

        return results;
    }

    /**
     * Squarify recursive function
     */
    function squarify(items, row, rect, results) {
        if (items.length === 0) {
            layoutRow(row, rect, results);
            return;
        }

        if (rect.width <= 0 || rect.height <= 0) return;

        const item = items[0];
        const remaining = items.slice(1);

        // Try adding item to current row
        const newRow = [...row, item];

        if (row.length === 0 ||
            worstRatio(newRow, rect) <= worstRatio(row, rect)) {
            // Adding improves or maintains aspect ratio
            squarify(remaining, newRow, rect, results);
        } else {
            // Layout current row and start new one
            const newRect = layoutRow(row, rect, results);
            squarify(items, [], newRect, results);
        }
    }

    /**
     * Calculate worst aspect ratio in a row
     */
    function worstRatio(row, rect) {
        if (row.length === 0) return Infinity;

        const rowSum = row.reduce((sum, item) => sum + item.normalizedValue, 0);
        const shorter = Math.min(rect.width, rect.height);

        if (shorter === 0 || rowSum === 0) return Infinity;

        const rowLength = rowSum / shorter;

        let worst = 0;
        for (const item of row) {
            const itemLength = item.normalizedValue / rowLength;
            const ratio = Math.max(rowLength / itemLength, itemLength / rowLength);
            if (ratio > worst) worst = ratio;
        }

        return worst;
    }

    /**
     * Layout a row and return remaining rectangle
     */
    function layoutRow(row, rect, results) {
        if (row.length === 0) return rect;

        const rowSum = row.reduce((sum, item) => sum + item.normalizedValue, 0);
        const horizontal = rect.width >= rect.height;

        let rowThickness, rowLength;
        if (horizontal) {
            rowThickness = rowSum / rect.height;
            rowLength = rect.height;
        } else {
            rowThickness = rowSum / rect.width;
            rowLength = rect.width;
        }

        let offset = 0;
        for (const item of row) {
            const itemLength = item.normalizedValue / rowThickness;

            let itemRect;
            if (horizontal) {
                itemRect = {
                    x: rect.x,
                    y: rect.y + offset,
                    width: rowThickness,
                    height: itemLength
                };
            } else {
                itemRect = {
                    x: rect.x + offset,
                    y: rect.y,
                    width: itemLength,
                    height: rowThickness
                };
            }

            results.push({
                name: item.name,
                proposals: item.proposals,
                value: item.value,
                rect: itemRect
            });

            offset += itemLength;
        }

        // Return remaining rectangle
        if (horizontal) {
            return {
                x: rect.x + rowThickness,
                y: rect.y,
                width: rect.width - rowThickness,
                height: rect.height
            };
        } else {
            return {
                x: rect.x,
                y: rect.y + rowThickness,
                width: rect.width,
                height: rect.height - rowThickness
            };
        }
    }

    // ========== VISUALIZATION HELPERS ==========

    /**
     * Find the dominant month (month with most proposals) for a proposer
     */
    function getDominantMonth(proposals) {
        const monthCounts = {};
        proposals.forEach(p => {
            const month = p.month || 1;
            monthCounts[month] = (monthCounts[month] || 0) + 1;
        });
        let maxMonth = 1;
        let maxCount = 0;
        Object.entries(monthCounts).forEach(([month, count]) => {
            if (count > maxCount) {
                maxCount = count;
                maxMonth = parseInt(month);
            }
        });
        return maxMonth;
    }

    /**
     * Get count of proposals with co-proposers
     */
    function getCoProposerCount(proposals) {
        return proposals.filter(p => p.coProposers).length;
    }

    /**
     * Build the treemap grid for a given period
     */
    function buildGrid(period) {
        const periodData = PROPOSAL_DATA[period];
        if (!periodData) {
            gridContainer.innerHTML = '<p style="padding: 2rem; color: #64748b;">Nu exista date pentru aceasta perioada.</p>';
            gridContainer.style.height = '200px';
            return;
        }

        // Get proposers and their counts
        const proposers = Object.entries(periodData).map(([name, proposals]) => ({
            name,
            proposals,
            value: proposals.length // Use count as the value for treemap
        }));

        // Sort by count descending (larger items first for better treemap)
        proposers.sort((a, b) => b.value - a.value);

        // Calculate container dimensions based on viewport
        const containerWidth = Math.min(window.innerWidth - 48, 1200);
        const containerHeight = Math.min(window.innerHeight - 200, 600);

        // Set container size
        gridContainer.style.width = containerWidth + 'px';
        gridContainer.style.height = containerHeight + 'px';

        // Run treemap algorithm
        const rect = { x: 0, y: 0, width: containerWidth, height: containerHeight };
        const layout = treemap(proposers, rect);

        // Clear grid
        gridContainer.innerHTML = '';

        // Create cards
        layout.forEach(item => {
            const { name, proposals, rect: r } = item;
            const party = getPartyForProposer(name, period);
            const coProposedCount = getCoProposerCount(proposals);

            const card = document.createElement('div');
            card.className = 'proposer-card';
            card.style.left = r.x + 'px';
            card.style.top = r.y + 'px';
            card.style.width = r.width + 'px';
            card.style.height = r.height + 'px';
            card.setAttribute('data-party', party);
            card.setAttribute('data-proposer', name);

            // Dynamic font scaling based on cell size
            const minDim = Math.min(r.width, r.height);
            const area = r.width * r.height;

            // Scale factors based on cell dimensions
            const nameFontSize = Math.max(8, Math.min(18, minDim * 0.11));
            const countFontSize = Math.max(14, Math.min(48, minDim * 0.28));
            const breakdownFontSize = Math.max(7, Math.min(12, minDim * 0.07));

            // Determine what to show based on cell size
            const isTiny = minDim < 45;
            const isSmall = minDim < 70;
            const showName = minDim >= 40;
            const showBreakdown = minDim >= 80 && coProposedCount > 0;

            // Build breakdown text (shows how many were co-proposed)
            let breakdownText = '';
            if (showBreakdown) {
                const soloCount = proposals.length - coProposedCount;
                breakdownText = soloCount > 0 ? `${soloCount} solo, ${coProposedCount} co-` : `${coProposedCount} co-`;
            }

            // Get party name for display
            const partyName = getPartyFullName ? getPartyFullName(party) : party;
            const showParty = minDim >= 55;
            const partyFontSize = Math.max(7, Math.min(11, minDim * 0.08));

            // Build card content with dynamic sizing
            let cardContent = '';
            if (showName) {
                cardContent += `<div class="proposer-card__name" style="font-size:${nameFontSize}px">${escapeHtml(name)}</div>`;
            }
            if (showParty) {
                cardContent += `<div class="proposer-card__party" style="font-size:${partyFontSize}px">${escapeHtml(partyName)}</div>`;
            }
            cardContent += `<div class="proposer-card__count" style="font-size:${countFontSize}px">${proposals.length}</div>`;
            if (breakdownText) {
                cardContent += `<div class="proposer-card__breakdown" style="font-size:${breakdownFontSize}px">${breakdownText}</div>`;
            }

            card.innerHTML = cardContent;

            // Add tooltip
            card.title = `${name} (${party}): ${proposals.length} proiecte`;

            card.addEventListener('click', () => openProposalModal(name, proposals));
            gridContainer.appendChild(card);
        });

        // Update inactive members section
        updateInactiveSection(period);
    }

    /**
     * Format full date for display (YYYY-MM-DD -> DD.MM.YYYY)
     */
    function formatFullDate(dateStr) {
        if (!dateStr || dateStr.length < 10) return '';
        const year = dateStr.substring(0, 4);
        const month = dateStr.substring(5, 7);
        const day = dateStr.substring(8, 10);
        return `${day}.${month}.${year}`;
    }

    /**
     * Get meeting type label in Romanian
     */
    function getMeetingTypeLabel(meetingType) {
        const labels = {
            'ordinary': 'ordinară',
            'extraordinary': 'extraordinară',
            'extraordinary_immediate': 'extraordinară de îndată',
            'de_indata': 'de îndată',
            'immediate': 'de îndată'
        };
        return labels[meetingType] || meetingType || 'ordinară';
    }

    /**
     * Open the proposal modal with details
     */
    function openProposalModal(name, proposals) {
        const party = getPartyForProposer(name, currentYear);
        modalTitle.textContent = `${name} (${party})`;

        const coProposedCount = getCoProposerCount(proposals);
        let countText = `${proposals.length} proiecte`;
        if (coProposedCount > 0) {
            const soloCount = proposals.length - coProposedCount;
            countText += ` (${soloCount} individual, ${coProposedCount} în echipă)`;
        }
        modalCount.textContent = countText;

        // Group proposals by meeting (date + type)
        const byMeeting = {};
        proposals.forEach(p => {
            const meetingKey = `${p.date}_${p.meetingType || 'ordinary'}`;
            if (!byMeeting[meetingKey]) {
                byMeeting[meetingKey] = {
                    date: p.date,
                    meetingType: p.meetingType || 'ordinary',
                    proposals: []
                };
            }
            byMeeting[meetingKey].proposals.push(p);
        });

        // Sort meetings by date
        const sortedMeetings = Object.values(byMeeting).sort((a, b) =>
            (a.date || '').localeCompare(b.date || '')
        );

        // Build HTML with legend
        let html = `
            <div class="modal-legend">
                <div class="modal-legend__item">
                    <span class="modal-legend__dot modal-legend__dot--solo"></span>
                    <span>Inițiativă proprie</span>
                </div>
                <div class="modal-legend__item">
                    <span class="modal-legend__dot modal-legend__dot--team"></span>
                    <span>Inițiativă comună</span>
                </div>
            </div>
        `;

        sortedMeetings.forEach(meeting => {
            const meetingLabel = getMeetingTypeLabel(meeting.meetingType);
            const dateLabel = formatFullDate(meeting.date);

            html += `
                <div class="meeting-section">
                    <div class="meeting-divider">
                        <span class="meeting-divider__label">Ședința ${meetingLabel} din data de ${dateLabel}</span>
                        <span class="meeting-divider__count">${meeting.proposals.length}</span>
                    </div>
                    <div class="meeting-divider__line"></div>
            `;

            // Sort by agenda position within meeting
            meeting.proposals.sort((a, b) => (a.agendaPosition || 0) - (b.agendaPosition || 0));

            meeting.proposals.forEach(p => {
                const hasCoProposers = p.coProposers && p.coProposers.trim();
                const itemClass = hasCoProposers ? 'proposal-item--team' : 'proposal-item--solo';
                const agendaNum = p.agendaPosition || '?';
                const fullTitle = p.topic || p.shortTitle || 'Fără titlu';
                const shortTitle = p.shortTitle || p.topic || 'Fără titlu';

                let metaText = '';
                if (hasCoProposers) {
                    metaText = `Împreună cu: ${escapeHtml(p.coProposers)}`;
                }

                html += `
                    <div class="proposal-item ${itemClass}" title="${escapeAttr(fullTitle)}">
                        <div class="proposal-item__position">${agendaNum}.</div>
                        <div class="proposal-item__content">
                            <div class="proposal-item__title">
                                ${escapeHtml(shortTitle)}
                            </div>
                            ${metaText ? `<div class="proposal-item__meta">${metaText}</div>` : ''}
                        </div>
                    </div>
                `;
            });

            html += '</div>';
        });

        modalBody.innerHTML = html;
        proposalModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    /**
     * Close the proposal modal
     */
    function closeProposalModal() {
        proposalModal.classList.remove('active');
        document.body.style.overflow = '';
    }

    /**
     * Open the info modal
     */
    function openInfoModal() {
        infoModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    /**
     * Close the info modal
     */
    function closeInfoModal() {
        infoModal.classList.remove('active');
        document.body.style.overflow = '';
    }

    /**
     * Handle year/period tab click
     */
    function handleYearClick(e) {
        const period = e.target.dataset.year;
        if (!period || period === currentYear) return;

        // Update active tab
        yearTabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.year === period);
        });

        currentYear = period;
        buildGrid(period);
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Escape text for use in HTML attributes (including quotes)
     */
    function escapeAttr(text) {
        if (!text) return '';
        return text
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    /**
     * Handle window resize
     */
    function handleResize() {
        buildGrid(currentYear);
    }

    /**
     * Initialize the application
     */
    function init() {
        // Set up year tab listeners
        yearTabs.forEach(tab => {
            tab.addEventListener('click', handleYearClick);
        });

        // Set initial active year
        const initialTab = document.querySelector(`.year-tab[data-year="${currentYear}"]`);
        if (initialTab) {
            initialTab.classList.add('active');
        }

        // Modal close handlers
        modalClose.addEventListener('click', closeProposalModal);
        modalBackdrop.addEventListener('click', closeProposalModal);
        infoClose.addEventListener('click', closeInfoModal);
        infoBackdrop.addEventListener('click', closeInfoModal);
        infoBtn.addEventListener('click', openInfoModal);

        // Keyboard handler
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeProposalModal();
                closeInfoModal();
            }
        });

        // Resize handler (debounced)
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(handleResize, 250);
        });

        // Build initial grid
        buildGrid(currentYear);
    }

    // Start the app
    init();
})();
