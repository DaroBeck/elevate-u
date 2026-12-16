"""AQA GCSE Geography 8035 topics, as the bank's outline numbers them, with
the words that file a question under each. The specification numbers its
physical themes (3.1.1.1 …) and resource themes (3.2.3.1 …); it leaves Urban
issues (3.2.1) and The changing economic world (3.2.2) unnumbered, so their
key ideas are ElevateU's 3.2.1a–d and 3.2.2a–d.
Terms are regular expressions; "term:3" weighs a term 3 (see build_mei_maths)."""

TOPICS = {
    # 3.1.1 The challenge of natural hazards
    "3.1.1.1": ["natural hazards?:7", "hazard risk:7", "risk from (a )?(natural )?hazards?:5", "types? of (natural )?hazards?:6", "vulnerab\\w*:3",
                "geological hazard|atmospheric hazard|hydrological hazard:6"],
    "3.1.1.2": ["earthquakes?:6", "volcan\\w*:6", "tectonic:7", "plate (margins?|boundar\\w*):7", "constructive|destructive|conservative:5", "magma|lava:5",
                "convection currents?:5", "subduction:6", "epicentre|focus|seismic|tsunami:5", "lahar|pyroclastic:5", "richter|magnitude:4"],
    "3.1.1.3": ["tropical storms?:7", "hurricanes?|cyclones?|typhoons?:7", "atmospheric circulation:7", "pressure belts?|hadley|ferrel|polar cell:6",
                "eye wall|eye of the storm|storm surge:6", "extreme weather:6", "weather hazards?:7", "drought|heatwave|snow|flood(ing)? in the UK:3",
                "Beast from the East|Somerset Levels|Storm \\w+:5", "low pressure|high pressure:3", "sea surface temperatures?:4"],
    "3.1.1.4": ["climate change:7", "global warming:7", "greenhouse (gas|effect):6", "carbon (dioxide|emissions?|capture):5", "Quaternary:7",
                "ice cores?|tree rings?:6", "orbital changes?|Milankovitch|solar output|sunspots?:6", "mitigation:6", "adaptation:5", "sea levels? ris\\w*|rising sea levels?:4",
                "international agreements?|Paris Agreement|Kyoto:4"],
    # 3.1.2 The living world
    "3.1.2.1": ["ecosystems?:6", "food (chain|web):7", "producers?|consumers?|decomposers?:6", "nutrient cycl\\w*:6", "biotic|abiotic:6", "biomes?:6",
                "pond|hedgerow|woodland|heathland:4", "small[- ]scale (UK )?ecosystem:7", "global ecosystems?:6", "tundra|savanna|grassland|temperate forest|coral:3"],
    "3.1.2.2": ["tropical rainforests?:8", "rainforests?:6", "deforestation:7", "canopy|emergent|understory|shrub layer|buttress roots?|drip tips?|lianas?|epiphytes?:6",
                "Amazon|Malaysia|Borneo:5", "logging:5", "selective logging:5", "ecotourism:3", "hardwoods?:5", "debt (reduction|for nature):5", "biodiversity:2"],
    "3.1.2.3": ["hot deserts?:8", "deserts?:5", "desertification:8", "Sahara|Thar|Sahel|Mojave|Western Desert:6", "cacti|cactus|camel:6", "overgrazing|over-cultivation:5",
                "fuel ?wood:4", "magic stones|stone lines|appropriate technology:4"],
    "3.1.2.4": ["cold environments?:8", "polar:6", "tundra:6", "permafrost:7", "Alaska|Svalbard|Antarctica|Greenland:6", "wilderness:6", "Arctic:5",
                "Antarctic Treaty:6", "polar bears?|caribou|musk ox|arctic fox:5", "fragile environments?:4"],
    # 3.1.3 Physical landscapes in the UK
    "3.1.3.1": ["upland (and|or) lowland:7", "upland areas?:4", "lowland areas?:4", "relief of the UK|UK.{0,20}relief:5", "major river systems?:6",
                "mountain|highland|Pennines|Snowdonia|Grampians:3"],
    "3.1.3.2": ["coast(al|line)?s?:6", "waves?:3", "constructive waves?|destructive waves?:7", "longshore drift:8", "headlands?|bays?:6", "wave[- ]cut (platform|notch):7",
                "caves?|arch(es)?|stacks?|stumps?:5", "spits?|bars?|sand dunes?|beach(es)?:5", "groynes?|sea walls?|rock armour|gabions?|beach nourishment|reprofiling|managed retreat|coastal realignment:7",
                "cliffs?:4", "fetch:5", "Swanage|Holderness|Dorset|Lyme Regis|Happisburgh|Mappleton|Medmerry:6", "slumping|rock ?falls?|sliding:4"],
    "3.1.3.3": ["rivers?:5", "hydrographs?:7", "discharge:6", "meanders?|ox-?bow lakes?:7", "waterfalls?|gorges?|interlocking spurs?:7", "lev[ée]es?|flood ?plains?|estuar\\w*:6",
                "long profile|cross profile|cross-section:6", "traction|saltation|suspension|solution:4", "hydraulic action|lateral erosion|vertical erosion:5",
                "flood(s|ing)?:3", "flood risk:5", "dams?|reservoirs?|embankments?|flood relief channels?|straightening:5", "flood (plain )?zoning|river restoration|flood warnings?:6",
                "lag time|peak (rainfall|discharge):7", "drainage basin|tributar\\w*|confluence|source|mouth:4", "Tees|Banbury|Boscastle|Jubilee River:6", "fluvial:6"],
    "3.1.3.4": ["glacia\\w*:7", "glaciers?:6", "ice age:6", "corries?|ar[êe]tes?|pyramidal peaks?|truncated spurs?|ribbon lakes?|hanging valleys?:7",
                "drumlins?|erratics?|moraines?|till|outwash:7", "plucking:7", "freeze-?thaw:5", "rotational slip|bulldozing:7", "U-shaped|glacial troughs?:7",
                "Lake District|Snowdonia|Cairngorms:6", "quarrying|forestry:3", "honeypot:5"],
    # 3.2.1 Urban issues and challenges
    "3.2.1a": ["urbanisation:7", "megacit\\w*:8", "urban (growth|population|areas?):4", "push (and|–|-) pull|push factors?|pull factors?:6", "rural-urban migration:6",
               "natural increase:4", "global pattern of urban change:7", "percentage .{0,30}urban:5"],
    "3.2.1b": ["slums?|squatter settlements?|favelas?:7", "informal (economy|sector):6", "Rio de Janeiro|Rio\\b|Lagos|Mumbai:7", "Rocinha|Makoko|Dharavi:7",
               "Favela Bairro|self-help:6", "urban poor:6", "LIC or NEE|NEE or LIC:3", "sanitation|clean water:3", "urban planning:4"],
    "3.2.1c": ["UK cit(y|ies):6", "London|Bristol|Birmingham|Manchester|Liverpool|Leeds:5", "regeneration:6", "urban sprawl:7", "rural-urban fringe:7",
               "commuter (settlements?|villages?):6", "brownfield|greenfield:7", "derelict\\w*|dereliction:5", "deprivation:6", "inequalit\\w*:4",
               "Temple Quarter|Olympic Park|Stratford|Salford Quays:6", "cultural mix:5", "urban greening:5", "migration .{0,40}city:3"],
    "3.2.1d": ["sustainab\\w* urban|urban sustainab\\w*:8", "sustainable cit\\w*:7", "green spaces?:5", "traffic congestion:6", "transport strateg\\w*:6",
               "recycling:4", "water conservation|energy conservation:5", "Freiburg|BedZED|Curitiba:7", "park and ride|congestion charg\\w*|cycle lanes?|trams?|bus lanes?:5"],
    # 3.2.2 The changing economic world
    "3.2.2a": ["development indicators?|measures? of development:8", "GNI|gross national income|GDP:6", "HDI|Human Development Index:7", "life expectancy:5",
               "infant mortality:5", "birth rates?|death rates?:4", "literacy rates?:5", "people per doctor:6", "Demographic Transition Model|DTM:8",
               "uneven development:7", "development gap:4", "HICs?|LICs?|NEEs?:2", "Brandt line:6", "quality of life:2"],
    "3.2.2b": ["reduc\\w* the development gap:8", "aid:3", "fair ?trade:7", "debt relief:7", "microfinance:7", "intermediate technology:7", "tourism:4",
               "Jamaica|Kenya|Tunisia:5", "investment:3"],
    "3.2.2c": ["TNCs?|transnational corporations?:7", "Nigeria:7", "Shell:5", "industrial structure:6", "manufacturing:4", "primary|secondary|tertiary|quaternary (sector|industr\\w*):4",
               "sectors? of (the )?(economy|employment):5", "trading relationships?|political relationships?:5", "international aid:5", "economic development:3", "Lagos:2"],
    "3.2.2d": ["de-?industrialisation:7", "post-industrial:7", "science parks?|business parks?:7", "north-south divide|north–south divide:8", "globalisation:5",
               "UK economy|economy of the UK:6", "Cambridge Science Park:7", "Commonwealth|European Union|EU\\b:4", "rural landscape:5", "HS2|ports?|airports?|road and rail:4",
               "Northern Powerhouse|enterprise zones?:6", "information technology:4", "Torr Quarry:7"],
    # 3.2.3 The challenge of resource management
    "3.2.3.1": ["resource management:7", "resources?:2", "food miles:7", "carbon footprint:4", "energy mix:6", "UK.{0,30}(food|water|energy) (supply|demand):4",
                "agribusiness:6", "water (surplus|deficit|transfer):6", "organic produce|seasonal food|high-value foods?:5"],
    "3.2.3.2": ["food (security|insecurity|supply|production|consumption):7", "calories?|calorie intake:6", "famine|undernutrition|malnutrition:6",
                "irrigation:5", "aeroponics|hydroponics:7", "new green revolution|biotechnology:6", "permaculture|urban farming:6", "Thanet Earth:7",
                "food:3"],
    "3.2.3.3": ["water (security|insecurity|supply|consumption|stress|scarcity|demand):7", "water transfer:6", "dams?|reservoirs?:3", "desalination:7",
                "groundwater|aquifers?:6", "water conservation|grey water:6", "Lesotho Highland Water|Wakel River:7", "water:2"],
    "3.2.3.4": ["energy (security|insecurity|supply|consumption|demand|mix):7", "fossil fuels?:5", "renewable|non-renewable:5", "fracking:7", "nuclear:4",
                "solar|wind|tidal|hydro-?electric|geothermal|biomass:4", "Chambamontera:7", "energy:2", "oil|gas|coal:3"],
    # 3.3 Geographical applications
    "3.3.1": ["resources booklet:8", "pre-?release:8", "Figure \\d.{0,40}resources booklet:6", "issue evaluation:8", "which option|option (1|2|3) is|do you think .{0,40} should:4",
              "decision|proposal|project:2"],
    "3.3.2": ["fieldwork:8", "enquiry:7", "data collection|collect(ing|ed)? data|primary data|secondary data:7", "sampling|random|systematic|stratified:6",
              "risk assessment:6", "your (own )?(enquiry|fieldwork|investigation|results)|you (carried out|collected|used):6", "hypothesis|aim of (the|your) enquiry:6",
              "conclusions?:3", "questionnaire|pedestrian count|environmental quality survey|bi-?polar:6"],
    # 3.4 Geographical skills
    "3.4.1": ["OS map|Ordnance Survey:8", "grid reference:8", "four-figure|six-figure:7", "contour lines?|spot heights?:6", "scale:2", "compass direction|north-?west|north-?east|south-?west|south-?east:3",
              "map:2", "atlas:4", "sketch map|annotated map:5", "distribution:2", "choropleth|isoline|flow line|dot map|proportional symbol:6"],
    "3.4.2": ["graph:4", "bar (chart|graph)|line graph|scatter (graph|plot)|pie chart|histogram|pictogram|rose diagram|climate graph|population pyramid|triangular graph:7",
              "complete (the|figure)|plot:4", "line of best fit:6", "annotat\\w*:2"],
    "3.4.3": ["calculate:6", "percentage:5", "ratio|proportion:4", "how many times:5", "increase|decrease:1", "show your working:4"],
    "3.4.4": ["median|mean|mode|range|interquartile|quartiles?:7", "modal class:7", "correlation:6", "anomal\\w*:4"],
    "3.4.5": ["photograph:5", "qualitative|quantitative:6", "data:2", "Figure \\d:1", "evidence from figure:4", "use (evidence from )?Figure:3", "using Figure:3"],
    "3.4.6": ["evaluate:4", "to what extent:5", "assess:3", "justify|justification:4", "how far do you agree:5", "suggest:2"],
    "3.4.7": ["SPaG|spelling, punctuation:8", "extended (writing|prose):5"],
}

PAPER_TOPICS = {"1": ["3.1", "3.4"], "2": ["3.2", "3.4"], "3": ["3.3", "3.4"]}

FALLBACK = None

SKILL_PREFIX = "3.4."     # skills only: such a part also takes its question's topic (build_aqa)

TOPIC_OVERRIDES = {}


def section_code(code, q, **_):
    """Paper 3: Section A (questions 1–3) is the issue evaluation, Section B (3 on) fieldwork."""
    if code.endswith("/3"):
        return "3.3.1" if int(q) <= 3 else "3.3.2"
    return None
