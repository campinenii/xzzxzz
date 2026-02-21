/**
 * Council Member Data - Political Party Affiliations
 * Two separate mandates: 2020-2024 and 2024-2028
 *
 * Source for 2024-2028: https://www.primariacampina.ro/consiliul-local-campina/componenta-consiliului-local-campina/
 * Oath ceremony: October 24, 2024
 * Mandate transition date: November 1, 2024
 */

// Mandate transition date (2024-2028 mandate starts on this date)
const MANDATE_TRANSITION_DATE = "2024-11-01";

const COUNCIL_2020_2024 = {
    mandate: "2020-2024",
    years: [2020, 2021, 2022, 2023],
    mayor: {
        name: "Moldoveanu Ioan Alin",
        party: "Independent"
    },
    members: {
        "Dumitrache Liviu": "USR",
        "Girbacica Adina": "USR",
        "Nica Emil Dan Cristian": "PNL",
        "Vane Viorica": "USR",
        "Marcu Florin": "PNL",
        "Cretu Valentin Mihai": "PLUS",
        "Lupu Livia Rodica": "PSD",
        "Davidescu Florin Liviu": "ProRomania",
        "Duran Andrei": "PSD",
        "Zagan Horatiu Teodor": "PSD",
        "Sabo Aron": "PMP",
        "Ene Bogdan Constantin": "PMP",
        "Anghelescu Marius": "PMP",
        "Grama Cezar": "Verde",
        "Gheorghe Roxana Elena": "Verde",
        "Ionescu Noemi Stefania": "Verde",
        "Briciu Liviu Mihai": "POL",
        "Rat Cosmin Gicu": "POL",
        "Filip Costel": "Independent"
    }
};

const COUNCIL_2024_2028 = {
    mandate: "2024-2028",
    years: [2025, 2026, 2027, 2028],
    mayor: {
        name: "Nistor Irina Mihaela",
        party: "PSD"
    },
    // Source: https://www.primariacampina.ro/consiliul-local-campina/componenta-consiliului-local-campina/
    // 19 council members total
    members: {
        // PSD (7 members)
        "Ciobotaru Gabriel": "PSD",
        "Davidescu Florin Liviu": "PSD",
        "Duran Andrei": "PSD",
        "Frincu Anda Loreda": "PSD",
        "Istrate Andrei": "PSD",
        "Lupu Livia Rodica": "PSD",
        "Moisescu Nicolae": "PSD",
        // PNL (5 members)
        "Filip Costel": "PNL",
        "Ionescu Noemi Stefania": "PNL",
        "Marcu Florin": "PNL",
        "Nica Emil Dan Cristian": "PNL",
        "Zamfirescu Iuliana Cornelia": "PNL",
        // PCC (3 members)
        "Dragomir Paul Marian": "PCC",
        "Leica Rudolf": "PCC",
        "Petre Mariana": "PCC",
        // ADU - Alianța Dreapta Unită (USR-PMP-Forța Dreptei) (2 members)
        "Cretu Valentin Mihai": "ADU",
        "Ene Bogdan Constantin": "ADU",
        // AUR (2 members)
        "Anghel Alexandru Serghei": "AUR",
        "Radulescu Ionut Mihnea": "AUR"
    }
};

/**
 * Get the appropriate council data for a given year/period
 * @param {string|number} yearOrPeriod - Year number or period string like "2024_early" or "2024_late"
 */
function getCouncilForYear(yearOrPeriod) {
    const periodStr = String(yearOrPeriod);

    // Handle 2024 split periods
    if (periodStr === "2024_early" || periodStr === "2024-early") {
        return COUNCIL_2020_2024;
    }
    if (periodStr === "2024_late" || periodStr === "2024-late") {
        return COUNCIL_2024_2028;
    }

    const yearNum = parseInt(periodStr);

    // 2024 transition: Nov 1, 2024 = new council starts
    // For regular year queries (not split), use old council for 2024
    if (yearNum <= 2024) {
        return COUNCIL_2020_2024;
    }
    return COUNCIL_2024_2028;
}

/**
 * Determine which period a date belongs to
 * @param {string} dateStr - Date string in YYYY-MM-DD format
 * @returns {string} Period identifier
 */
function getPeriodForDate(dateStr) {
    if (!dateStr || dateStr.length < 10) return "2025";

    const year = dateStr.substring(0, 4);
    if (year === "2024") {
        // Nov 1, 2024 is the transition
        return dateStr >= MANDATE_TRANSITION_DATE ? "2024_late" : "2024_early";
    }
    return year;
}

/**
 * Get political party for a proposer in a given year
 */
function getPartyForProposer(name, year) {
    // Check if it's a commission
    if (name.startsWith('[Comisi')) {
        return 'Commission';
    }

    // Check if it's N/A
    if (name.startsWith('[N/A')) {
        return 'Commission';
    }

    const council = getCouncilForYear(year);

    // Check if it's the mayor
    if (name === council.mayor.name) {
        return council.mayor.party;
    }

    // Check council members
    if (council.members[name]) {
        return council.members[name];
    }

    // For members not in current council but in other council (e.g., former members still proposing)
    const otherCouncil = council === COUNCIL_2020_2024 ? COUNCIL_2024_2028 : COUNCIL_2020_2024;
    if (otherCouncil.members[name]) {
        return otherCouncil.members[name];
    }

    // Check if it's a mayor from either period
    if (name === COUNCIL_2020_2024.mayor.name) {
        return COUNCIL_2020_2024.mayor.party;
    }
    if (name === COUNCIL_2024_2028.mayor.name) {
        return COUNCIL_2024_2028.mayor.party;
    }

    // Unknown - return neutral
    return 'Independent';
}

/**
 * Get all council members for a specific mandate period
 * @param {string|number} yearOrPeriod - Year or period identifier
 */
function getCouncilMembersForYear(yearOrPeriod) {
    const council = getCouncilForYear(yearOrPeriod);
    return Object.keys(council.members);
}

/**
 * Get full party name for display
 */
function getPartyFullName(partyCode) {
    const names = {
        'PSD': 'PSD',
        'PNL': 'PNL',
        'USR': 'USR',
        'PLUS': 'PLUS',
        'PCC': 'PCC',
        'PMP': 'PMP',
        'Verde': 'Verde',
        'POL': 'POL',
        'AUR': 'AUR',
        'ADU': 'ADU',
        'ProRomania': 'ProRomânia',
        'Independent': 'Independent',
        'Commission': 'Comisie',
        'Mayor': 'Primar'
    };
    return names[partyCode] || partyCode;
}

/**
 * Check if a name is a commission (not an individual)
 */
function isCommissionName(name) {
    return name.startsWith('[Comisi') || name.startsWith('[N/A');
}

/**
 * Check if a name is a mayor
 */
function isMayorName(name) {
    return name === COUNCIL_2020_2024.mayor.name || name === COUNCIL_2024_2028.mayor.name;
}
