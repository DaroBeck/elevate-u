"""AQA GCSE French 8658: the specification's three themes and their topics (1.1.1 is Theme 1, topic 1,
its first sub-topic). A question is filed by the words of its own text, French or English, the
passage it is set on included; the codes follow the specification's numbering, and the filing is
ElevateU's estimate.

The Listening papers' recordings are per question (audio in papers.json, served beside the crops)."""

_THEMES = {
    # Theme 1: Identity and culture
    "1.1.1": ["famille", "family", "parents?", "mère", "père", "frères?", "sœurs?", "soeurs?", "mum", "dad", "brothers?", "sisters?",
              "ami(?:e|s|es)?", "copains?", "copines?", "friends?:2", "friendship", "amitié", "s'entendre", "s'entend", "je m'entends",
              "get(?:s|ting)? on", "relations?", "grands?-parents", "grandparents", "cousins?", "enfants?", "personnalité", "caractère",
              "personality", "argue|dispute|se dispute", "jumeaux|jumelle|twins?"],
    "1.1.2": ["mariage", "marriage", "se marier", "marié(?:e|s)?", "married", "wedding", "noces?", "partenaire", "partner(?:ship)?",
              "pacs", "divorce(?:r|d)?:2", "mari|husband", "femme|wife|épouse", "se marier:3|get(?:ting)? married:3", "vie de couple", "enfants? un jour|have children", "célibataire", "single", "fiancé(?:e)?", "couple:2", "vivre ensemble", "live together"],
    "1.2.1": ["réseaux sociaux:3", "social media:3", "social networks?:2", "facebook", "instagram", "twitter", "snapchat", "tiktok",
              "en ligne", "online", "internet", "blog", "poster|publier|post(?:s|ed|ing)? (?:photos?|messages?)",
              "harcèlement", "cyber", "bullying online", "vie privée", "privacy", "selfies?", "followers?|abonnés"],
    "1.2.2": ["portables?:2", "téléphones?", "mobile:2", "phones?", "smartphones?", "tablettes?", "tablets?", "ordinateurs?", "computers?",
              "technologie", "technology", "applis?", "apps?", "jeux vidéo", "video games?", "textos?|sms|texts?", "écrans?|screens?",
              "télécharger|download", "en ligne|online"],
    "1.3.1": ["musique:3", "music:3", "chanteu(?:r|se)s?", "singers?", "chansons?", "songs?", "concerts?", "groupes? de musique|band",
              "guitare|guitar", "piano", "rap|rock|pop|jazz", "écouter|listen(?:ing)? to music", "instruments?", "festival de musique"],
    "1.3.2": ["cinéma:3", "cinema:3", "films?:2", "movies?", "télé(?:vision)?:2", "tv:2", "télévisions?", "émissions?", "programmes?",
              "séries?", "series", "documentaires?", "documentar(?:y|ies)", "acteurs?|actrices?|actors?|actress", "streaming", "netflix",
              "dessins animés|cartoons?", "théâtre|theatre"],
    "1.3.3": ["nourriture:2", "food:2", "manger", "eat(?:s|ing)?", "repas", "meals?", "restaurants?:2", "cuisine", "cook(?:s|ing)?",
              "plats?", "dish(?:es)?", "petit déjeuner|breakfast", "déjeuner|lunch", "dîner|dinner", "boissons?|drinks?", "fruits?",
              "légumes|vegetables", "viande|meat", "poisson|fish", "fromage|cheese", "pain|bread", "gâteaux?|cakes?", "café",
              "pizzas?", "sandwichs?|sandwich(?:es)?", "végétarien(?:ne)?s?|vegetarians?", "menu", "serveu(?:r|se)|waiter|waitress",
              "commander|order(?:ed)?", "chips|frites"],
    "1.3.4": ["sport:3", "sports?:2", "football|foot", "tennis", "natation|swimming", "nager|swim", "rugby", "basket|basketball",
              "vélo|cycling|cyclisme", "équipes?|teams?", "match(?:es)?", "jouer au|play(?:s|ing)? (?:football|tennis|rugby)",
              "gymnase|gym", "entraînement|training", "ski|skier", "courir|running|course", "jeux olympiques|olympic"],
    "1.4": ["fêtes?:2", "festivals?:2", "festivities", "noël:3", "christmas:3", "pâques|easter", "anniversaires?|birthdays?",
            "quatorze juillet|14 juillet|bastille", "nouvel an|new year", "ramadan|aïd|eid", "carnaval|carnival", "célébrer|celebrat\\w+",
            "traditions?|traditionnel(?:le)?s?|traditional", "coutumes?|customs?", "chandeleur|épiphanie|galette|crêpes?",
            "fête de la musique", "cadeaux?|presents?|gifts?", "feux d'artifice|fireworks", "défilé|parade"],
    # Theme 2: Local, national, international and global areas of interest
    "2.1": ["ville:2", "town:2", "village", "quartier", "neighbourhood|area", "région|region", "maison:2", "house:2", "home:2",
            "appartement|flat|apartment", "chambre|bedroom", "jardin|garden", "habiter|habite|live(?:s)? in", "centre-ville|town centre",
            "magasins?|shops?", "parc|park", "bibliothèque|library", "piscine|swimming pool", "transports?|bus|trains?|tram|métro",
            "campagne|countryside", "banlieue|suburbs?", "pièces?|rooms?", "cuisine \\(room\\)|salon|living room", "voisins?|neighbours?",
            "rues?|streets?", "bâtiments?|buildings?", "zone piétonne|pedestrian", "loger|logement|housing"],
    "2.2.1": ["bénévol(?:e|at|ement)s?:3", "volunteer(?:s|ing)?:3", "charité:3", "charit(?:y|ies):3", "associations? caritatives?",
              "aider les autres|help(?:ing)? others", "collecter|raise money|collect money", "dons?|donat\\w+",
              "personnes âgées|elderly", "associations?:2", "refuge|sanctuaire|animaux abandonnés|abandoned animals", "aide humanitaire|humanitarian", "handicapé(?:e|s)?|disabled", "secours populaire|restos du cœur|croix-rouge|red cross"],
    "2.2.2": ["santé:3", "health(?:y|ily)?:3", "malsain|unhealthy", "fumer|smok(?:e|ing)", "tabac|cigarettes?", "alcool|alcohol",
              "drogues?|drugs?", "régime|diet", "équilibré(?:e)?|balanced", "forme|fit(?:ness)?", "exercice|exercise",
              "dormir|sleep", "sommeil", "obésité|obesity|overweight", "stress", "bien-être|well-?being", "malade|ill(?:ness)?"],
    "2.3.1": ["environnement:3", "environment(?:al)?:3", "pollution:2", "polluer|pollut\\w+", "recycl\\w+:2", "planète|planet",
              "climat|climate", "réchauffement|global warming", "déchets|rubbish|waste", "énergie|energy", "écolo(?:gique|s)?|eco-friendly|green",
              "plastique|plastic", "protéger la nature|protect", "sacs? en plastique|bags?", "transports? en commun|public transport",
              "inondations?|floods?", "sécheresse|drought", "arbres?|trees?", "espèces?|species", "électricité|electricity"],
    "2.3.2": ["pauvreté:3", "poverty:3", "pauvres?|poor", "sans-abri:3", "sdf:3", "homeless(?:ness)?:3", 
              "faim|hunger|hungry", "dans la rue|on the streets?", "inégalité|inequality", "pays en voie de développement|developing countr(?:y|ies)"],
    "2.4": ["vacances:3", "holidays?:3", "voyage(?:r|s)?|travel(?:l?ing)?", "tourism\\w*|touris(?:me|tes?)", "hôtels?|hotels?",
            "camping|campsite", "auberge de jeunesse|youth hostel", "plage|beach", "mer|sea(?:side)?", "montagnes?|mountains?",
            "à l'étranger|abroad", "avion|plane|flight|vol", "valise|suitcase", "réserv\\w+|book(?:ed|ing)", "visite(?:r)?|visit(?:ed|ing)?",
            "séjour|stay", "excursions?|trip", "monuments?|château", "météo|weather", "soleil|sun(?:ny)?", "pleuvoir|pleut|rain",
            "gîte|chambre d'hôte"],
    # Theme 3: Current and future study and employment
    "3.1": ["matières?:3", "subjects?:3", "maths|mathématiques", "(?<!en )(?<!in )anglais|(?<!in )(?<!into )english", "(?<!en )français|(?<!into )french lessons?", "histoire|history",
            "géographie|geography", "sciences?|biologie|chimie|physique", "dessin|art", "musique \\(matière\\)|eps|education physique",
            "informatique|ict|computing", "langues?|languages?", "examens?|exams?", "(?:bonnes|mauvaises) notes|good marks|grades", "devoirs|homework",
            "réviser|revis(?:e|ion)", "étudier|study", "emploi du temps|timetable", "leçons?|lessons?"],
    "3.2": ["école:3", "school:3", "collège:3", "college", "profs?|professeurs?|teachers?", "élèves?|pupils?|students?",
            "règles?|rules?|règlement", "uniforme|uniform", "cantine|canteen", "récré(?:ation)?|break(?: ?time)?:2", "salle de classe|classroom",
            "bâtiments scolaires|school buildings?", "journée scolaire|school day", "clubs?", "sortie scolaire|school trip",
            "harcèlement scolaire|bullying", "échange scolaire|exchange", "directeur|directrice|head ?teacher", "trimestre|term",
            "pression|pressure", "redoubler"],
    "3.3": ["post-16|après le collège|after (?:year 11|gcses?):3", "bac(?:calauréat)?:2", "lycée:2", "apprenti(?:e|s)?:3|apprentice:3",
            "études:2|studies:2", "continuer|continue", "étudiants?|university students?", "a levels?|a-levels?", "université|university",
            "fac(?:ulté)?", "études supérieures|further education|higher education", "apprentissages?|apprenticeships?",
            "formation|training", "continuer mes études|continue (?:my|your|their) studies|stay on", "année sabbatique:3|gap year:3",
            "diplômes?|qualifications?", "sixth form|seconde|terminale|première"],
    "3.4": ["métiers?:3", "jobs?:3", "emplois?:2", "travail(?:ler)?:2", "work(?:s|ing)?", "career(?:s)?:3", "carrière",
            "professions?", "salaire|salary|wages?|pay", "petit boulot|part-time job|part-time", "stage|work experience",
            "patron|boss", "entreprise|company|firm", "bureau|office", "médecin|doctor", "infirmi(?:er|ère)|nurse", "avocat|lawyer",
            "ingénieur|engineer", "vétérinaire|vet", "plus tard|in the future|ambitions?|rêve|dream", "gagner de l'argent|earn",
            "babysitting|garder des enfants", "candidature|apply|application", "chômage|unemploy\\w+", "entretien|interview", "collègues?|colleagues?"],
}

# The Higher writing tasks print their theme ("Theme 1 – Identity and culture"): it outweighs any word
TOPICS = {c: terms + [rf"theme {c[0]}\s*[–-]:8"] for c, terms in _THEMES.items()}

TITLES = {
    "1": ("Theme 1: Identity and culture", {
        "1.1": ("Me, my family and friends", {"1.1.1": "Relationships with family and friends", "1.1.2": "Marriage and partnership"}),
        "1.2": ("Technology in everyday life", {"1.2.1": "Social media", "1.2.2": "Mobile technology"}),
        "1.3": ("Free-time activities", {"1.3.1": "Music", "1.3.2": "Cinema and TV", "1.3.3": "Food and eating out", "1.3.4": "Sport"}),
        "1.4": ("Customs and festivals in French-speaking countries and communities", {}),
    }),
    "2": ("Theme 2: Local, national, international and global areas of interest", {
        "2.1": ("Home, town, neighbourhood and region", {}),
        "2.2": ("Social issues", {"2.2.1": "Charity and voluntary work", "2.2.2": "Healthy and unhealthy living"}),
        "2.3": ("Global issues", {"2.3.1": "The environment", "2.3.2": "Poverty and homelessness"}),
        "2.4": ("Travel and tourism", {}),
    }),
    "3": ("Theme 3: Current and future study and employment", {
        "3.1": ("My studies", {}),
        "3.2": ("Life at school and college", {}),
        "3.3": ("Education post-16", {}),
        "3.4": ("Jobs, career choices and ambitions", {}),
    }),
}

TOPIC_OVERRIDES = {}
