// Original mastery prompts mapped to exact IDs from the linked awarding-body outlines.
// Existing topic keys are untouched. Add a curated skill beneath its verified parent only.
const enrichment = {
  "gcse/history/edexcel": {
    "[\"1hi0\",\"option-1\",\"option-1:1\"]": [
      "Explain what shifted responsibility for enforcement from communities to professional police",
      "Compare the purposes of transportation and nineteenth-century prison reform",
      "Explain how crowded housing affected policing in Whitechapel",
      "Judge what one surviving local record can and cannot reveal about crime"
    ],
    "[\"1hi0\",\"option-1\",\"option-1:2\"]": [
      "Contrast an explanation based on miasma with one based on germ theory",
      "Explain why a scientific discovery does not immediately change medical practice",
      "Trace a wounded soldier’s route from the front line to longer-term care",
      "Explain how one problem on the Western Front shaped the way injuries were treated"
    ],
    "[\"1hi0\",\"option-2\",\"option-2:4\"]": [
      "Explain what the religious settlement tried to achieve and why it faced opposition",
      "Connect a political or religious threat to a specific decision by Elizabeth’s government",
      "Compare two reasons why relations with Spain deteriorated",
      "Explain how schooling or leisure varied with social position"
    ],
    "[\"1hi0\",\"option-3\",\"option-3:4\"]": [
      "Explain how disagreements about postwar Europe made cooperation harder",
      "Explain the significance of the Berlin Blockade for relations between the superpowers",
      "Connect the outcome of the Cuban Missile Crisis to later efforts to limit escalation",
      "Explain how Gorbachev’s policies contributed to the end of the Cold War"
    ],
    "[\"1hi0\",\"option-4\",\"option-4:2\"]": [
      "Explain how the Weimar government confronted one economic crisis and one political threat",
      "Compare two reasons for the Nazis’ electoral gains after 1929",
      "Distinguish Hitler’s appointment as chancellor from the later consolidation of dictatorship",
      "Compare how Nazi policies affected the daily lives of two different groups"
    ],
    "[\"1hi0\",\"specification-topics\",\"1\"]": [
      "Build a timeline that identifies a turning point and a long-running continuity",
      "Compare the rate of change across two periods using evidence from both",
      "Explain how two factors combined to drive or delay one change",
      "Judge the usefulness of a contemporary source for a precise local enquiry",
      "Propose a follow-up source and explain what its evidence could establish"
    ],
    "[\"1hi0\",\"specification-topics\",\"2\"]": [
      "Describe two distinct features of a named event or institution",
      "Explain a decision using evidence about the ruler and one competing pressure",
      "Distinguish a trigger from an underlying political or social cause",
      "Compare the weight of competing explanations using a stated criterion",
      "Support a judgement with a factor not supplied in the question"
    ],
    "[\"1hi0\",\"specification-topics\",\"3\"]": [
      "Order three developments and explain why that sequence matters",
      "Show how one development contributed to another",
      "Distinguish immediate consequences from longer-term effects",
      "Use two historically specific details to explain significance",
      "Explain why the same event mattered differently to two groups"
    ],
    "[\"1hi0\",\"specification-topics\",\"4\"]": [
      "Draw an inference and support it with a precise source detail",
      "Judge the usefulness of two sources for the same enquiry in context",
      "Identify the main difference between two historians’ claims",
      "Explain how differing evidence or emphasis could produce those interpretations",
      "Evaluate a named interpretation against the alternative and contextual knowledge"
    ]
  },
  "gcse/english-literature/ocr": {
    "[\"gcse\",\"specification-topics\",\"1\"]": [
      "Compare how two extracts of the same genre approach a shared theme",
      "Explain how differences in narration or stagecraft affect two extracts",
      "Compare the way characters respond to a similar problem",
      "Use a short quotation from each extract in one comparative paragraph",
      "Connect a moment from a studied extract to a different point in the full text",
      "Build a whole-text argument using evidence from the beginning and end"
    ],
    "[\"gcse\",\"specification-topics\",\"2\"]": [
      "Make a claim about the extract and connect it to the novel as a whole",
      "Trace how a motif changes meaning across three points in the novel",
      "Compare what the narrator reveals with what the characters know",
      "Explain how a shift in chronology or viewpoint shapes sympathy",
      "Connect a relevant nineteenth-century convention to a specific detail",
      "Plan both an extract-led and a discursive response for the same theme"
    ],
    "[\"gcse\",\"specification-topics\",\"3\"]": [
      "Compare an anthology poem and a linked unseen poem on a given theme",
      "Explain what changes at a stanza break or turning point",
      "Analyse how sound and rhythm affect a speaker’s attitude",
      "Write one paragraph comparing methods rather than listing techniques",
      "Support a reading of a poem with evidence from different stanzas",
      "Explain how a poem from the cluster could connect to more than one theme"
    ],
    "[\"gcse\",\"specification-topics\",\"4\"]": [
      "Link a speaker’s choice of words to their immediate dramatic purpose",
      "Distinguish what the audience knows from what a character believes",
      "Explain how a change in verse or prose affects a scene",
      "Trace character development through an opening scene and a later turning point",
      "Link the extract to another scene that complicates the same idea",
      "Proofread a full response for accurate sentence boundaries and literary vocabulary"
    ]
  },
  "gcse/french/aqa": {
    "[\"aqa-8652-foundation\",\"specification-topics\",\"1\"]": [
      "Introduce a family member and say how you get on",
      "Describe one healthy habit and give a reason for it",
      "Describe a typical school day in time order"
    ],
    "[\"aqa-8652-foundation\",\"specification-topics\",\"2\"]": [
      "Give an opinion about a sport and justify it",
      "Say what you did at a recent celebration",
      "Describe a public figure and say why you admire them"
    ],
    "[\"aqa-8652-foundation\",\"specification-topics\",\"3\"]": [
      "Ask about train times and confirm the ticket price",
      "Say how you use your phone to keep in touch",
      "Describe your area and suggest one environmental improvement"
    ],
    "[\"aqa-8652-higher\",\"specification-topics\",\"1\"]": [
      "Contrast a past routine with a change you want to make",
      "Compare two career ideas and justify your preference",
      "Explain what helped resolve a disagreement with a friend"
    ],
    "[\"aqa-8652-higher\",\"specification-topics\",\"2\"]": [
      "Compare two celebrations using specific details",
      "Explain how a role model influenced a choice",
      "Justify your opinion of a hobby while acknowledging a drawback"
    ],
    "[\"aqa-8652-higher\",\"specification-topics\",\"3\"]": [
      "Explain the trade-offs of using social media every day",
      "Compare two ways to reach a destination and justify your choice",
      "Explain a local environmental problem and propose a workable response"
    ]
  },
  "gcse/spanish/aqa": {
    "[\"aqa-8692-foundation\",\"specification-topics\",\"1\"]": [
      "Describe a close friend and explain why you get on",
      "Give two details about your diet and one simple reason",
      "Describe a favourite class and what you do in it"
    ],
    "[\"aqa-8692-foundation\",\"specification-topics\",\"2\"]": [
      "Describe a music activity and give an opinion about it",
      "Say how you celebrated a special occasion with your family",
      "Name a person you admire and describe what they do"
    ],
    "[\"aqa-8692-foundation\",\"specification-topics\",\"3\"]": [
      "Ask for directions and check how long the journey takes",
      "Say what you use an app for and how often",
      "Describe your town and suggest one way to reduce waste"
    ],
    "[\"aqa-8692-higher\",\"specification-topics\",\"1\"]": [
      "Compare a past school routine with your current one",
      "Explain a future training or career plan and one alternative",
      "Describe a friendship difficulty and say how you dealt with it"
    ],
    "[\"aqa-8692-higher\",\"specification-topics\",\"2\"]": [
      "Use specific details to compare two cultural events",
      "Explain how a public figure changed your view of something",
      "Justify an opinion of a leisure activity and weigh a drawback"
    ],
    "[\"aqa-8692-higher\",\"specification-topics\",\"3\"]": [
      "Discuss advantages and downsides of sharing information online",
      "Compare two holiday plans and justify the option you prefer",
      "Explain the consequences of a local environmental issue and propose a response"
    ]
  },
  "a-level/biology/aqa": {
    "[\"aqa-7402\",\"1\",\"1~3.1.1:1\"]": [
      "Distinguish condensation from hydrolysis using a named bond"
    ],
    "[\"aqa-7402\",\"1\",\"1~3.1.4:4\"]": [
      "Explain the link between protein structure and enzyme activity",
      "Interpret initial-rate data at different substrate concentrations"
    ],
    "[\"aqa-7402\",\"1\",\"1~3.1.3:3\"]": [
      "Link triglyceride structure to its role in energy storage"
    ],
    "[\"aqa-7402\",\"2\",\"2~3.2.1:1\"]": [
      "Compare the structures of prokaryotic and eukaryotic cells",
      "Calculate actual size using a micrograph scale bar"
    ],
    "[\"aqa-7402\",\"2\",\"2~3.2.3:3\"]": [
      "Distinguish facilitated diffusion from active transport"
    ],
    "[\"aqa-7402\",\"2\",\"2~3.2.4:4\"]": [
      "Explain the role of memory cells in a secondary immune response"
    ],
    "[\"aqa-7402\",\"3\",\"3~3.3.2:2\"]": [
      "Relate exchange-surface features to diffusion distance and rate"
    ],
    "[\"aqa-7402\",\"3\",\"3~3.3.4:4\"]": [
      "Interpret a shift in an oxygen dissociation curve at a higher carbon dioxide concentration",
      "Explain how water loss at the leaf helps maintain water movement through xylem"
    ],
    "[\"aqa-7402\",\"3\",\"3~3.3.3:3\"]": [
      "Describe how a sodium ion gradient enables glucose co-transport in the ileum"
    ],
    "[\"aqa-7402\",\"4\",\"4~3.4.2:2\"]": [
      "Infer the effect of a base substitution on a polypeptide"
    ],
    "[\"aqa-7402\",\"4\",\"4~3.4.3:3\"]": [
      "Distinguish a change in DNA base sequence from a change in chromosome number after non-disjunction"
    ],
    "[\"aqa-7402\",\"4\",\"4~3.4.7:7\"]": [
      "Use data to compare genetic diversity in two populations"
    ],
    "[\"aqa-7402\",\"4\",\"4~3.4.5:5\"]": [
      "Interpret a branching diagram using shared ancestry"
    ],
    "[\"aqa-7402\",\"5\",\"5\"]": [
      "Link the products of the light-dependent reactions to carbon fixation",
      "Explain how regenerating NAD allows glycolysis to continue without oxygen",
      "Calculate efficiency of biomass transfer from paired data"
    ],
    "[\"aqa-7402\",\"6\",\"6\"]": [
      "Interpret a graph showing phases of an action potential",
      "Explain how feedback regulates blood glucose concentration",
      "Relate calcium ions to the sliding-filament mechanism"
    ],
    "[\"aqa-7402\",\"7\",\"7~3.7.2:2\"]": [
      "Use allele frequencies to calculate an expected genotype frequency",
      "Distinguish selection from genetic drift"
    ],
    "[\"aqa-7402\",\"7\",\"7~3.7.4:4\"]": [
      "Justify a sampling design for estimating population size"
    ],
    "[\"aqa-7402\",\"8\",\"8\"]": [
      "Explain how a transcription factor can change gene expression in a cell",
      "Explain how DNA methylation can alter expression without changing base sequence",
      "Interpret a DNA fragment pattern in a genetic screening context"
    ]
  },
  "gcse/geography/edexcel-a": {
    "[\"1ga0\",\"specification-topics\",\"1\"]": [
      "Explain how geology influences a named UK landscape",
      "Recognise a landform from contour and map evidence"
    ],
    "[\"1ga0\",\"specification-topics\",\"2\"]": [
      "Explain how atmospheric circulation affects contrasting climates",
      "Link a named tropical cyclone’s physical hazards to its impacts"
    ],
    "[\"1ga0\",\"specification-topics\",\"3\"]": [
      "Distinguish biodiversity from ecosystem productivity",
      "Explain how a local management decision affects a food web"
    ],
    "[\"1ga0\",\"specification-topics\",\"4\"]": [
      "Infer how population changes alter a city’s land use",
      "Compare costs and benefits of one urban regeneration scheme"
    ],
    "[\"1ga0\",\"specification-topics\",\"5\"]": [
      "Explain why two development indicators may disagree",
      "Evaluate who gains from a development strategy"
    ],
    "[\"1ga0\",\"specification-topics\",\"6\"]": [
      "Explain an energy or water supply-demand mismatch",
      "Evaluate a management scheme for your chosen resource"
    ],
    "[\"1ga0\",\"specification-topics\",\"7\"]": [
      "Justify a sampling interval in your rivers or coasts enquiry",
      "Explain how tide or recent rainfall limits your findings"
    ],
    "[\"1ga0\",\"specification-topics\",\"8\"]": [
      "Explain how site choice could bias a human fieldwork result",
      "Match a data display to your enquiry question"
    ],
    "[\"1ga0\",\"specification-topics\",\"9\"]": [
      "Weigh two responses to a current UK challenge using evidence",
      "Distinguish local and national effects of a proposed policy"
    ]
  },
  "gcse/geography/edexcel-b": {
    "[\"1gb0\",\"specification-topics\",\"1\"]": [
      "Compare contrasting risks of one tectonic and one climatic hazard",
      "Explain how vulnerability changes the impact of a tropical cyclone"
    ],
    "[\"1gb0\",\"specification-topics\",\"2\"]": [
      "Interpret uneven development using more than one indicator",
      "Evaluate who benefits from growth in the chosen emerging country"
    ],
    "[\"1gb0\",\"specification-topics\",\"3\"]": [
      "Link migration and natural increase to the growth of a named city",
      "Weigh the trade-offs of an urban management strategy"
    ],
    "[\"1gb0\",\"specification-topics\",\"4\"]": [
      "Relate the shape of a UK landform to its physical processes",
      "Explain why a management measure could transfer risk elsewhere"
    ],
    "[\"1gb0\",\"specification-topics\",\"5\"]": [
      "Explain how a change in employment reshapes a UK place",
      "Compare evidence of change in two parts of a UK city"
    ],
    "[\"1gb0\",\"specification-topics\",\"6\"]": [
      "Justify a sampling choice for both fieldwork contexts",
      "Explain how one methodological limit changes confidence in a conclusion"
    ],
    "[\"1gb0\",\"specification-topics\",\"7\"]": [
      "Explain a link between climate and the distribution of biomes",
      "Trace one way people depend on the biosphere"
    ],
    "[\"1gb0\",\"specification-topics\",\"8\"]": [
      "Explain how a cause of deforestation creates effects at two scales",
      "Evaluate a forest conservation approach from two perspectives"
    ],
    "[\"1gb0\",\"specification-topics\",\"9\"]": [
      "Distinguish the size of energy reserves from how accessible they are",
      "Justify an energy policy using costs and environmental trade-offs"
    ]
  },
  "a-level/sociology/aqa": {
    "[\"aqa-7192\",\"specification-topics\",\"3.1.1\"]": [
      "Compare how functionalists and Marxists interpret the role of schooling",
      "Use an example to distinguish an in-school process from an external explanation for attainment",
      "Evaluate whether marketisation benefits pupils from different social backgrounds"
    ],
    "[\"aqa-7192\",\"specification-topics\",\"3.1.2\"]": [
      "Explain how access to a school might influence what an observer can record",
      "Adapt a research method to the practical and ethical constraints of studying pupils",
      "Evaluate how teacher authority affects the validity of pupil interviews"
    ],
    "[\"aqa-7192\",\"specification-topics\",\"3.1.3 / 3.3.2\"]": [
      "Compare a positivist and an interpretivist account of good sociological evidence",
      "Distinguish the reliability of a method from the validity of its findings",
      "Explain how values may influence the choice of research question"
    ],
    "[\"aqa-7192\",\"specification-topics\",\"3.3.1\"]": [
      "Apply labelling theory to explain how a reaction to deviance could amplify it",
      "Contrast right realist and left realist explanations of crime",
      "Explain how a change in reporting or policing can affect recorded crime"
    ],
    "[\"aqa-7192\",\"option-1\",\"option-1:1\"]": [
      "Explain how socialisation can shape identity without determining it"
    ],
    "[\"aqa-7192\",\"option-1\",\"option-1:2\"]": [
      "Compare explanations for a change in household diversity"
    ],
    "[\"aqa-7192\",\"option-1\",\"option-1:3\"]": [
      "Explain why class can influence health outcomes as well as access to care"
    ],
    "[\"aqa-7192\",\"option-1\",\"option-1:4\"]": [
      "Distinguish absolute poverty from relative poverty in a welfare debate"
    ],
    "[\"aqa-7192\",\"option-2\",\"option-2:1\"]": [
      "Compare evidence for secularisation with evidence for religious change"
    ],
    "[\"aqa-7192\",\"option-2\",\"option-2:2\"]": [
      "Contrast modernisation and dependency explanations of uneven development"
    ],
    "[\"aqa-7192\",\"option-2\",\"option-2:3\"]": [
      "Explain how selection and presentation can affect the news agenda"
    ],
    "[\"aqa-7192\",\"option-2\",\"option-2:4\"]": [
      "Compare class and status as explanations for differences in life chances"
    ]
  },
  "gcse/sociology/aqa": {
    "[\"aqa-8192\",\"1\",\"1\"]": [
      "Explain how primary and secondary socialisation can teach different expectations"
    ],
    "[\"aqa-8192\",\"2\",\"2\"]": [
      "Use an example to distinguish a norm, a value and a social role"
    ],
    "[\"aqa-8192\",\"3\",\"3~3.3.1:1\"]": [
      "Compare two explanations of why families are important to society"
    ],
    "[\"aqa-8192\",\"3\",\"3~3.3.2:2\"]": [
      "Identify a family form from the relationships in a household description"
    ],
    "[\"aqa-8192\",\"3\",\"3~3.3.3:3\"]": [
      "Use a household example to explain a division of domestic labour"
    ],
    "[\"aqa-8192\",\"3\",\"3~3.3.6:6\"]": [
      "Explain why a change in divorce rates can have more than one cause"
    ],
    "[\"aqa-8192\",\"4\",\"4~3.4.3:3\"]": [
      "Compare one home-based and one school-based explanation of class differences in attainment"
    ],
    "[\"aqa-8192\",\"4\",\"4~3.4.4:4\"]": [
      "Explain how a teacher label could change a pupil’s classroom experience"
    ],
    "[\"aqa-8192\",\"5\",\"5~3.5.1:1\"]": [
      "Explain why an act may be viewed as deviant in one setting but not another"
    ],
    "[\"aqa-8192\",\"5\",\"5~3.5.2:2\"]": [
      "Distinguish a formal sanction from an informal one"
    ],
    "[\"aqa-8192\",\"5\",\"5~3.5.4:4\"]": [
      "Identify a reason a reported crime figure may differ from a victim survey"
    ],
    "[\"aqa-8192\",\"6\",\"6~3.6.3:3\"]": [
      "Explain how unequal access to resources can affect life chances"
    ],
    "[\"aqa-8192\",\"6\",\"6~3.6.4:4\"]": [
      "Use an example to distinguish relative and absolute poverty"
    ],
    "[\"aqa-8192\",\"7\",\"7\"]": [
      "Compare two research methods for investigating the same social issue",
      "Explain how recruitment can make a sample unrepresentative",
      "Identify a confidentiality issue and suggest a proportionate safeguard"
    ]
  },
  "a-level/computer-science/ocr": {
    "[\"ocr-h446\",\"1\",\"1:1\"]": [
      "Trace how the program counter and instruction register change in the fetch-decode-execute cycle",
      "Explain why more cores do not always reduce the runtime of a program"
    ],
    "[\"ocr-h446\",\"1\",\"1:2\"]": [
      "Choose between magnetic, solid-state and optical storage for a stated workload"
    ],
    "[\"ocr-h446\",\"2\",\"2:1\"]": [
      "Explain how paging supports virtual memory",
      "Compare interrupt-driven and polling approaches in a system scenario"
    ],
    "[\"ocr-h446\",\"2\",\"2:2\"]": [
      "Distinguish lexical analysis from syntax analysis in the compilation process"
    ],
    "[\"ocr-h446\",\"2\",\"2:3\"]": [
      "Choose an agile or waterfall development process for a stated set of constraints"
    ],
    "[\"ocr-h446\",\"3\",\"3:1\"]": [
      "Identify primary and foreign keys and explain how they preserve relationships",
      "Normalise a small relation to reduce redundant data",
      "Choose lossless or lossy compression for a particular file and justify the trade-off"
    ],
    "[\"ocr-h446\",\"4\",\"4:1\"]": [
      "Represent a negative integer in two’s complement and check its range",
      "Trace push and pop operations on a stack",
      "Simplify a Boolean expression and verify it with a truth table"
    ],
    "[\"ocr-h446\",\"5\",\"5:1\"]": [
      "Evaluate a computing scenario from both the privacy and accessibility perspectives"
    ],
    "[\"ocr-h446\",\"6\",\"6:1\"]": [
      "Identify details an abstraction should omit without changing the problem being solved",
      "Break a complex problem into subproblems with defined inputs and outputs"
    ],
    "[\"ocr-h446\",\"7\",\"7:1\"]": [
      "Design normal, boundary and erroneous test cases for an input rule",
      "Trace a recursive call sequence to its base case"
    ],
    "[\"ocr-h446\",\"8\",\"8:1\"]": [
      "Trace breadth-first and depth-first search on the same tree",
      "Compare the time growth of two algorithms as the input size increases",
      "Trace Dijkstra’s algorithm on a positively weighted graph"
    ],
    "[\"ocr-h446\",\"9\",\"9:1\"]": [
      "Produce measurable success criteria from user needs"
    ],
    "[\"ocr-h446\",\"9\",\"9:2\"]": [
      "Describe how the proposed data structures support the solution design"
    ],
    "[\"ocr-h446\",\"9\",\"9:3\"]": [
      "Use an observed test failure to justify and document an iteration"
    ],
    "[\"ocr-h446\",\"9\",\"9:4\"]": [
      "Evaluate the finished solution against the original success criteria"
    ]
  },
  "gcse/english-language/edexcel": {
    "[\"1EN0\",\"1\",\"1:1\"]": [
      "Trace a shift in what the narrator notices",
      "Explain how a short quotation supports an inference about a character",
      "Evaluate an interpretation using evidence from more than one point in the extract"
    ],
    "[\"1EN0\",\"2\",\"2:1\"]": [
      "Plan an opening, turning point and ending for the chosen prompt",
      "Use paragraph breaks to shift time, place or viewpoint",
      "Edit sentence boundaries without losing the intended voice"
    ],
    "[\"1EN0\",\"3\",\"3:1\"]": [
      "Draw a supported inference from each non-fiction text",
      "Compare how two writers frame the same issue",
      "Test an evaluation against details from the specified text"
    ],
    "[\"1EN0\",\"4\",\"4:1\"]": [
      "Set a clear purpose and adapt the register to the named reader",
      "Shape paragraphs to develop a position rather than repeat it",
      "Revise a transactional opening so the form and audience are immediately clear"
    ],
    "[\"1EN2\",\"specification-topics\",\"1\"]": [
      "Use sentence context to infer the meaning of an unfamiliar expression in older non-fiction",
      "Support an inference with one precise detail from the specified source",
      "Evaluate a writer’s choice of evidence or example"
    ],
    "[\"1EN2\",\"specification-topics\",\"2\"]": [
      "Distinguish the audience’s likely concerns from the writer’s goal",
      "Arrange a transactional response so each paragraph advances the purpose",
      "Edit pronoun reference and punctuation where they obscure the message"
    ],
    "[\"1EN2\",\"specification-topics\",\"3\"]": [
      "Distinguish how a narrator and a first-person witness present experience",
      "Compare how two writers shape different impressions of a shared theme",
      "Explain how a structural shift changes the reader’s expectations"
    ],
    "[\"1EN2\",\"specification-topics\",\"4\"]": [
      "Turn a writing prompt into one manageable scene",
      "Use setting details to convey a viewpoint without explaining it directly",
      "Choose a sentence pattern to change pace and check the resulting punctuation"
    ]
  },
  "gcse/english-language/ocr": {
    "[\"gcse\",\"specification-topics\",\"1\"]": [
      "Separate a writer’s explicit claim from an implied attitude",
      "Compare how two non-fiction texts build credibility",
      "Support a synthesis with a precise detail from each text"
    ],
    "[\"gcse\",\"specification-topics\",\"2\"]": [
      "Identify the purpose, form and audience before planning the response",
      "Order reasons so the most convincing detail supports the intended outcome",
      "Choose examples and register suited to the reader"
    ],
    "[\"gcse\",\"specification-topics\",\"3\"]": [
      "Explain how narrative viewpoint limits what the reader knows",
      "Trace a change in tension across the passage",
      "Compare how writers use openings or endings to shape an impression"
    ],
    "[\"gcse\",\"specification-topics\",\"4\"]": [
      "Plan a scene around a change in situation or understanding",
      "Vary descriptive focus and sentence length to control pace",
      "Revise a paragraph for a consistent tense and viewpoint"
    ]
  },
  "gcse/english-literature/edexcel": {
    "[\"linear\",\"specification-topics\",\"1\"]": [
      "Analyse stage dialogue or action in a supplied Shakespeare extract",
      "Build a whole-play argument using a moment outside the extract",
      "Connect a relevant contextual detail to an interpretation of the play"
    ],
    "[\"linear\",\"specification-topics\",\"2\"]": [
      "Select moments from the studied post-1914 text that test a thematic argument",
      "Explain how the chosen genre shapes meaning, using dialogue, narration or dramatic action as appropriate",
      "Check expression and literary vocabulary when editing an essay"
    ],
    "[\"linear\",\"specification-topics\",\"3\"]": [
      "Analyse how the nineteenth-century novelist makes a detail significant in the extract",
      "Trace a theme across an early and a late moment in the novel",
      "Use contextual knowledge only where it deepens the interpretation"
    ],
    "[\"linear\",\"specification-topics\",\"4\"]": [
      "Select a second anthology poem that offers a useful contrast",
      "Pair quotations around a shared idea instead of writing separate mini-essays",
      "Compare how form or structure shapes a voice, mood or theme"
    ],
    "[\"linear\",\"specification-topics\",\"5\"]": [
      "Infer who speaks, who is addressed and what changes in an unfamiliar poem",
      "Build a comparison around an effect rather than a list of techniques",
      "Support a contrast between two unfamiliar poems using details from both"
    ]
  },
  "gcse/biology/aqa": {
    "[\"gcse\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.5:5\"]": [
      "Convert between millimetres and micrometres",
      "Calculate magnification from measured and actual size",
      "Distinguish magnification from resolution",
      "Produce a labelled drawing from a light microscope"
    ],
    "[\"gcse\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.2:2\"]": [
      "Identify nucleus, cytoplasm, membrane, mitochondria and ribosomes",
      "Explain the functions of cellulose walls, chloroplasts and the permanent vacuole"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.2:2\"]": [
      "Predict the direction of net water movement across a partially permeable membrane",
      "Calculate percentage change of mass from raw results",
      "Estimate the concentration giving zero mass change from a graph"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.1:1\"]": [
      "Link concentration gradient, temperature and surface area to diffusion rate",
      "Relate surface area to volume ratio to the need for an exchange surface"
    ],
    "[\"gcse\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.3:3\"]": [
      "Explain why moving particles against a concentration gradient requires energy",
      "Distinguish how root hair cells absorb minerals from how water enters them"
    ],
    "[\"gcse\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.6:6\"]": [
      "Distinguish an allele, a genotype and a phenotype",
      "Construct a genetic cross using a Punnett square",
      "State an offspring probability as a ratio, fraction or percentage"
    ],
    "[\"gcse\",\"4\",\"4~4.4.1:1\",\"4~4.4.1:1~4.4.1.2:2\"]": [
      "Identify the limiting factor from a graph",
      "Explain when increasing light intensity stops increasing rate",
      "Compare an investigation’s independent, dependent and control variables"
    ],
    "[\"gcse\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.3:3\"]": [
      "Relate the structure of red blood cells to oxygen transport",
      "Distinguish the roles of plasma, platelets and white blood cells"
    ],
    "[\"gcse\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.2:2\"]": [
      "Trace the route of blood through the double circulation",
      "Relate the structure of arteries, veins and capillaries to their functions"
    ]
  },
  "gcse/combined-science/aqa": {
    "[\"aqa-8464\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.5:5\"]": [
      "Convert between millimetres and micrometres",
      "Calculate magnification from measured and actual size",
      "Distinguish magnification from resolution",
      "Produce a labelled drawing from a light microscope"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.1:1\",\"1~4.1.1:1~4.1.1.2:2\"]": [
      "Identify nucleus, cytoplasm, membrane, mitochondria and ribosomes",
      "Explain the functions of cellulose walls, chloroplasts and the permanent vacuole"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.2:2\"]": [
      "Predict the direction of net water movement across a partially permeable membrane",
      "Calculate percentage change of mass from raw results",
      "Estimate the concentration giving zero mass change from a graph"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.1:1\"]": [
      "Link concentration gradient, temperature and surface area to diffusion rate",
      "Relate surface area to volume ratio to the need for an exchange surface"
    ],
    "[\"aqa-8464\",\"1\",\"1~4.1.3:3\",\"1~4.1.3:3~4.1.3.3:3\"]": [
      "Explain why moving particles against a concentration gradient requires energy",
      "Distinguish how root hair cells absorb minerals from how water enters them"
    ],
    "[\"aqa-8464\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.4:4\"]": [
      "Distinguish an allele, a genotype and a phenotype",
      "Construct a genetic cross using a Punnett square",
      "State an offspring probability as a ratio, fraction or percentage"
    ],
    "[\"aqa-8464\",\"4\",\"4~4.4.1:1\",\"4~4.4.1:1~4.4.1.2:2\"]": [
      "Identify the limiting factor from a graph",
      "Explain when increasing light intensity stops increasing rate",
      "Compare an investigation’s independent, dependent and control variables"
    ],
    "[\"aqa-8464\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.3:3\"]": [
      "Relate the structure of red blood cells to oxygen transport",
      "Distinguish the roles of plasma, platelets and white blood cells"
    ],
    "[\"aqa-8464\",\"2\",\"2~4.2.2:2\",\"2~4.2.2:2~4.2.2.2:2\"]": [
      "Trace the route of blood through the double circulation",
      "Relate the structure of arteries, veins and capillaries to their functions"
    ],
    "[\"aqa-8464\",\"9\",\"9~5.2.1:1\",\"9~5.2.1:1~5.2.1.4:4\"]": [
      "Draw dot-and-cross diagrams for simple covalent molecules",
      "Explain sharing of electron pairs; distinguish a bond from an intermolecular force"
    ],
    "[\"aqa-8464\",\"8\",\"8~5.1.2:1\",\"8~5.1.2:1~5.1.2.6:5\"]": [
      "Use electron arrangement to explain the reactivity trend",
      "Predict halogen displacement from a halide solution"
    ],
    "[\"aqa-8464\",\"13\",\"13~5.6.1:1\",\"13~5.6.1:1~5.6.1.1:1\"]": [
      "Calculate a mean rate from change in mass or volume and time",
      "Use a tangent to estimate an instantaneous rate where required",
      "Compare rates and total product on different reaction curves"
    ],
    "[\"aqa-8464\",\"11\",\"11~5.4.3:3\",\"11~5.4.3:3~5.4.3.4:4\"]": [
      "Identify ions other than those originally dissolved",
      "Predict the gases or metals formed at each electrode",
      "Explain which competing ion is discharged using the prescribed rules"
    ],
    "[\"aqa-8464\",\"13\",\"13~5.6.2:2\",\"13~5.6.2:2~5.6.2.3:3\"]": [
      "Recognise the need for a closed system",
      "Explain why the forward and reverse rates are equal at equilibrium"
    ],
    "[\"aqa-8464\",\"19\",\"19~6.2.2:2\"]": [
      "Apply current and potential difference rules for both circuit types",
      "Calculate total resistance for components in series",
      "Explain how adding a parallel branch changes total resistance"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.3:3\"]": [
      "Use force–extension data to identify the limit of proportionality",
      "Calculate spring constant from the linear part of a force–extension graph"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.5:5\",\"22~6.5.5:5~6.5.5.2:2\"]": [
      "Select a positive direction and give momenta signed values",
      "Use conservation of momentum to calculate an unknown mass or velocity (higher tier)"
    ],
    "[\"aqa-8464\",\"21\",\"21~6.4.2:2\",\"21~6.4.2:2~6.4.2.3:3\"]": [
      "Read a half-life from a decay graph",
      "Calculate a remaining fraction after several half-lives",
      "Explain why individual decays are unpredictable but a sample shows a trend"
    ],
    "[\"aqa-8464\",\"22\",\"22~6.5.2:2\"]": [
      "Calculate work done using force in the direction of motion and distance",
      "Explain why work against friction transfers energy to thermal stores"
    ]
  },
  "gcse/chemistry/aqa": {
    "[\"aqa-8462\",\"2\",\"2~4.2.1:1\",\"2~4.2.1:1~4.2.1.4:4\"]": [
      "Draw dot-and-cross diagrams for simple covalent molecules",
      "Explain sharing of electron pairs; distinguish a bond from an intermolecular force"
    ],
    "[\"aqa-8462\",\"1\",\"1~4.1.2:1\",\"1~4.1.2:1~4.1.2.6:5\"]": [
      "Use electron arrangement to explain the reactivity trend",
      "Predict halogen displacement from a halide solution"
    ],
    "[\"aqa-8462\",\"6\",\"6~4.6.1:1\",\"6~4.6.1:1~4.6.1.1:1\"]": [
      "Calculate a mean rate from change in mass or volume and time",
      "Use a tangent to estimate an instantaneous rate where required",
      "Compare rates and total product on different reaction curves"
    ],
    "[\"aqa-8462\",\"4\",\"4~4.4.3:3\",\"4~4.4.3:3~4.4.3.4:4\"]": [
      "Identify ions other than those originally dissolved",
      "Predict the gases or metals formed at each electrode",
      "Explain which competing ion is discharged using the prescribed rules"
    ],
    "[\"aqa-8462\",\"6\",\"6~4.6.2:2\",\"6~4.6.2:2~4.6.2.3:3\"]": [
      "Recognise the need for a closed system",
      "Explain why the forward and reverse rates are equal at equilibrium"
    ],
    "[\"aqa-8462\",\"3\",\"3~4.3.3:2\",\"3~4.3.3:2~4.3.3.1:1\"]": [
      "Calculate theoretical yield from a balanced equation",
      "Calculate percentage yield and explain why the actual yield can be lower"
    ],
    "[\"aqa-8462\",\"4\",\"4~4.4.2:2\",\"4~4.4.2:2~4.4.2.5:5\"]": [
      "Identify the end point in an acid–alkali titration",
      "Calculate a mean titre from concordant readings",
      "Use volume, concentration and mole ratio to determine unknown concentration where required"
    ]
  },
  "gcse/physics/aqa": {
    "[\"aqa-8463\",\"2\",\"2~4.2.2:2\"]": [
      "Apply current and potential difference rules for both circuit types",
      "Calculate total resistance for components in series",
      "Explain how adding a parallel branch changes total resistance"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.3:3\"]": [
      "Use force–extension data to identify the limit of proportionality",
      "Calculate spring constant from the linear part of a force–extension graph"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.7:7\",\"5~4.5.7:7~4.5.7.2:2\"]": [
      "Select a positive direction and give momenta signed values",
      "Use conservation of momentum to calculate an unknown mass or velocity (higher tier)"
    ],
    "[\"aqa-8463\",\"4\",\"4~4.4.2:2\",\"4~4.4.2:2~4.4.2.3:3\"]": [
      "Read a half-life from a decay graph",
      "Calculate a remaining fraction after several half-lives",
      "Explain why individual decays are unpredictable but a sample shows a trend"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.2:2\"]": [
      "Calculate work done using force in the direction of motion and distance",
      "Explain why work against friction transfers energy to thermal stores"
    ],
    "[\"aqa-8463\",\"5\",\"5~4.5.7:7\",\"5~4.5.7:7~4.5.7.3:3\"]": [
      "Calculate force from momentum change and time (higher tier)",
      "Explain how increasing impact time reduces average force (higher tier)"
    ]
  },
  "gcse/mathematics/edexcel": {
    "[\"F\",\"1\",\"1:1\",\"1:1~exact-calculations-with-fractions-and-surds:5\"]": [
      "Add unlike fractions using a common denominator",
      "Multiply and divide mixed numbers",
      "Simplify surds and rationalise a denominator where required"
    ],
    "[\"F\",\"1\",\"1:2\",\"1:2~fractions-and-percentages-as-operators:3\"]": [
      "Find a percentage of a quantity with a multiplier",
      "Recover the original amount after a percentage change",
      "Compare repeated percentage changes using multipliers"
    ],
    "[\"F\",\"2\",\"2:3\",\"2:3~linear-and-quadratic-equations:1\"]": [
      "Rearrange a linear equation with unknowns on both sides",
      "Solve a quadratic by factorising",
      "Choose a quadratic method appropriate to the expression and tier"
    ],
    "[\"F\",\"2\",\"2:2\",\"2:2~quadratic-and-other-graphs:2\"]": [
      "Find the roots using the graph’s axis crossings",
      "Identify the turning point and line of symmetry of a quadratic"
    ],
    "[\"F\",\"6\",\"6~collecting-and-displaying-data:1\",\"6~collecting-and-displaying-data:1~sampling:1\"]": [
      "Explain why a sample might be biased",
      "Choose a sampling approach and interpret limits of the conclusion"
    ]
  },
  "igcse/chemistry/edexcel": {
    "[\"linear\",\"1\",\"1~1a:1\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"linear\",\"1\",\"1~1a:10\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"modular\",\"1\",\"1~1a:1\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"modular\",\"1\",\"1~1a:6\"]": [
      "Explain changes of state using particle motion and spacing",
      "Interpret changes of state on a heating or cooling curve"
    ],
    "[\"linear\",\"1\",\"1~1c:3\"]": [
      "Use atomic and mass numbers to count protons and neutrons",
      "Distinguish atoms, ions and isotopes",
      "Use isotope abundance to calculate relative atomic mass where required"
    ],
    "[\"modular\",\"1\",\"1~1c:3\"]": [
      "Use atomic and mass numbers to count protons and neutrons",
      "Distinguish atoms, ions and isotopes",
      "Use isotope abundance to calculate relative atomic mass where required"
    ],
    "[\"linear\",\"2\",\"2~2f:6\"]": [
      "Choose apparatus to deliver a measured aliquot and titrant",
      "Recognise an endpoint and use concordant titres",
      "Use the balanced equation to relate amounts of acid and alkali"
    ],
    "[\"modular\",\"2\",\"2~2c:3\"]": [
      "Choose apparatus to deliver a measured aliquot and titrant",
      "Recognise an endpoint and use concordant titres",
      "Use the balanced equation to relate amounts of acid and alkali"
    ],
    "[\"linear\",\"3\",\"3~3b:2\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"modular\",\"7\",\"7~7b:1\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"modular\",\"7\",\"7~7b:3\"]": [
      "Predict how concentration, temperature and surface area affect rate",
      "Interpret mass-loss or gas-volume measurements against time",
      "Explain the catalyst’s effect in terms of activation energy"
    ],
    "[\"linear\",\"3\",\"3~3c:3\"]": [
      "Recognise a reversible reaction and explain dynamic equilibrium",
      "Use a change in conditions to predict which side is favoured where required"
    ],
    "[\"modular\",\"7\",\"7~7c:2\"]": [
      "Recognise a reversible reaction and explain dynamic equilibrium",
      "Use a change in conditions to predict which side is favoured where required"
    ]
  },
  "igcse/biology/edexcel": {
    "[\"linear\",\"1\",\"1:1\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"modular\",\"1\",\"1~1a:1\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"modular\",\"1\",\"1~1a:3\"]": [
      "Identify the characteristics of living organisms in observations",
      "Distinguish respiration from breathing and excretion from egestion"
    ],
    "[\"linear\",\"2\",\"2:7\"]": [
      "Relate alveolar structure and blood supply to efficient exchange",
      "Compare inhalation and exhalation using pressure changes",
      "Explain factors that maintain diffusion gradients"
    ],
    "[\"modular\",\"2\",\"2~2g:7\"]": [
      "Relate alveolar structure and blood supply to efficient exchange",
      "Compare inhalation and exhalation using pressure changes",
      "Explain factors that maintain diffusion gradients"
    ],
    "[\"linear\",\"3\",\"3:2\"]": [
      "Distinguish genotype, phenotype, homozygous and heterozygous",
      "Use a monohybrid cross to predict offspring ratios",
      "Explain how sex chromosomes determine sex"
    ],
    "[\"modular\",\"4\",\"4~4b:2\"]": [
      "Distinguish genotype, phenotype, homozygous and heterozygous",
      "Use a monohybrid cross to predict offspring ratios",
      "Explain how sex chromosomes determine sex"
    ],
    "[\"linear\",\"4\",\"4:3\"]": [
      "Trace carbon through photosynthesis, feeding, respiration and decomposition",
      "Trace nitrogen through fixation, nitrification, uptake and denitrification where required"
    ],
    "[\"modular\",\"5\",\"5~5c:3\"]": [
      "Trace carbon through photosynthesis, feeding, respiration and decomposition",
      "Trace nitrogen through fixation, nitrification, uptake and denitrification where required"
    ]
  },
  "a-level/biology/ocr-a": {
    "[\"h420\",\"3\",\"3.1.1\",\"3.1.1:1\"]": [
      "Calculate surface area to volume ratio and use it to explain why diffusion alone may be insufficient"
    ],
    "[\"h420\",\"3\",\"3.1.1\",\"3.1.1:3\"]": [
      "Read tidal volume and breathing rate from a spirometer trace and calculate minute ventilation"
    ],
    "[\"h420\",\"3\",\"3.1.1\",\"3.1.1:4\"]": [
      "Explain how countercurrent flow maintains a diffusion gradient along a fish gill"
    ],
    "[\"h420\",\"3\",\"3.1.2\",\"3.1.2:2\"]": [
      "Use pressure differences to explain tissue fluid formation and return",
      "Trace excess tissue fluid through lymph vessels back to the blood"
    ],
    "[\"h420\",\"3\",\"3.1.2\",\"3.1.2:3\"]": [
      "Use a cardiac pressure graph to predict when an atrioventricular or semilunar valve opens"
    ],
    "[\"h420\",\"3\",\"3.1.2\",\"3.1.2:5\"]": [
      "Compare oxygen affinity using a haemoglobin dissociation curve",
      "Explain how increased carbon dioxide supports oxygen unloading in active tissues"
    ],
    "[\"h420\",\"3\",\"3.1.3\",\"3.1.3:2\"]": [
      "State what a potometer actually measures and why it only estimates transpiration"
    ],
    "[\"h420\",\"3\",\"3.1.3\",\"3.1.3:4\"]": [
      "Link sucrose loading to a pressure difference between a source and a sink"
    ],
    "[\"h420\",\"5\",\"5.2.1\",\"5.2.1:2\"]": [
      "Calculate the Rf of a separated pigment and compare it with a reference value"
    ],
    "[\"h420\",\"5\",\"5.2.1\",\"5.2.1:3\"]": [
      "Connect proton movement through ATP synthase to ATP formation in a chloroplast",
      "Compare the products of cyclic and non-cyclic photophosphorylation"
    ],
    "[\"h420\",\"5\",\"5.2.1\",\"5.2.1:4\"]": [
      "Distinguish the role of ATP from that of reduced NADP in converting GP to TP"
    ],
    "[\"h420\",\"5\",\"5.2.1\",\"5.2.1:5\"]": [
      "Predict how cutting carbon dioxide supply changes GP and RuBP concentrations"
    ],
    "[\"h420\",\"5\",\"5.2.2\",\"5.2.2:4\"]": [
      "Explain the role of oxygen as the final electron acceptor in aerobic respiration"
    ],
    "[\"h420\",\"5\",\"5.2.2\",\"5.2.2:6\"]": [
      "Calculate respiratory quotient from gas-volume data and infer a likely substrate"
    ],
    "[\"h420\",\"2\",\"2.1.4\",\"2.1.4:5\"]": [
      "Select an observable change that represents enzyme activity",
      "Calculate an initial rate from the tangent to a progress curve",
      "Explain why measuring early reduces the effect of substrate depletion"
    ],
    "[\"h420\",\"2\",\"2.1.5\",\"2.1.5:5\"]": [
      "Predict net water movement using a water-potential gradient",
      "Estimate equal water potential from percentage mass-change data"
    ],
    "[\"h420\",\"2\",\"2.1.4\",\"2.1.4:4\"]": [
      "Compare competitive and non-competitive inhibition",
      "Explain how a cofactor or coenzyme can be necessary for enzyme function"
    ],
    "[\"h420\",\"4\",\"4.2.1\",\"4.2.1:2\"]": [
      "Choose random quadrats or a transect for a sampling question",
      "Calculate Simpson’s Index of Diversity using the given formula",
      "Distinguish species richness from species evenness"
    ],
    "[\"h420\",\"6\",\"6.1.2\",\"6.1.2:2\"]": [
      "Use allele notation on the X chromosome to represent a sex-linked cross",
      "Calculate the probability of a specified offspring phenotype and sex"
    ]
  },
  "as-level/chemistry/edexcel": {
    "[\"8ch0\",\"1\",\"1\",\"1:1.1\"]": [
      "Calculate a weighted mean from isotope masses and percentage abundances",
      "Recover an unknown abundance from a two-isotope relative atomic mass"
    ],
    "[\"8ch0\",\"1\",\"1\",\"1:1.2\"]": [
      "Identify the first electron removed from a new shell in successive ionisation data",
      "Explain a break in the across-period ionisation trend by comparing the subshells involved"
    ],
    "[\"8ch0\",\"3\",\"3\",\"3:3.1\"]": [
      "Find an unknown oxidation number in a charged polyatomic ion",
      "Use oxidation numbers to distinguish disproportionation from a redox change involving two elements"
    ],
    "[\"8ch0\",\"8\",\"8\",\"8:8.3\"]": [
      "Construct a Hess cycle from formation data and reverse the sign of a reversed step",
      "Check that the summed Hess steps cancel every intermediate species"
    ],
    "[\"8ch0\",\"9\",\"9\",\"9:9.2\"]": [
      "Compare the fraction above the same activation energy on two labelled distributions",
      "Explain why changing temperature does not move the activation-energy marker"
    ],
    "[\"8ch0\",\"10\",\"10\",\"10:10.1\"]": [
      "Predict how forward and reverse rates initially respond to a concentration change",
      "Distinguish restoring equal rates from restoring the original concentrations"
    ]
  },
  "a-level/chemistry/edexcel": {
    "[\"9ch0\",\"5\",\"5\",\"5:5.5\"]": [
      "Convert titre volumes from cm³ to dm³",
      "Use n = cV and a balanced equation in a multistep titration calculation",
      "Account for dilution or taking an aliquot"
    ],
    "[\"9ch0\",\"10\",\"10\",\"10:10.2\"]": [
      "Construct the expression with stoichiometric powers",
      "Calculate Kc and infer units from the expression",
      "Use equilibrium concentrations rather than initial values"
    ],
    "[\"9ch0\",\"12\",\"12\",\"12:12.4\"]": [
      "Identify equivalence, buffer and steep-change regions",
      "Choose an indicator whose transition range matches the vertical region",
      "Compare the curves for strong and weak acid–base combinations"
    ],
    "[\"9ch0\",\"14\",\"14\",\"14:14.1\"]": [
      "Choose oxidation and reduction half-equations from standard potentials",
      "Calculate a standard cell emf",
      "Explain limitations when conditions are not standard"
    ],
    "[\"9ch0\",\"7\",\"7~7B:2\",\"7~7B:2:7B.1\"]": [
      "Use absorption data to identify functional groups",
      "Distinguish positive evidence from a missing expected absorption"
    ],
    "[\"9ch0\",\"1\",\"1\",\"1:1.1\"]": [
      "Calculate a weighted mean from isotope masses and percentage abundances",
      "Recover an unknown abundance from a two-isotope relative atomic mass"
    ],
    "[\"9ch0\",\"1\",\"1\",\"1:1.2\"]": [
      "Identify the first electron removed from a new shell in successive ionisation data",
      "Explain a break in the across-period ionisation trend by comparing the subshells involved"
    ],
    "[\"9ch0\",\"3\",\"3\",\"3:3.1\"]": [
      "Find an unknown oxidation number in a charged polyatomic ion",
      "Use oxidation numbers to distinguish disproportionation from a redox change involving two elements"
    ],
    "[\"9ch0\",\"8\",\"8\",\"8:8.3\"]": [
      "Construct a Hess cycle from formation data and reverse the sign of a reversed step",
      "Check that the summed Hess steps cancel every intermediate species"
    ],
    "[\"9ch0\",\"9\",\"9\",\"9:9.2\"]": [
      "Compare the fraction above the same activation energy on two labelled distributions",
      "Explain why changing temperature does not move the activation-energy marker"
    ],
    "[\"9ch0\",\"10\",\"10\",\"10:10.1\"]": [
      "Predict how forward and reverse rates initially respond to a concentration change",
      "Distinguish restoring equal rates from restoring the original concentrations"
    ],
    "[\"9ch0\",\"11\",\"11\",\"11:11.1\"]": [
      "Calculate each partial pressure from its mole fraction and the total pressure",
      "Determine the units of Kp from the net power of pressure terms"
    ],
    "[\"9ch0\",\"12\",\"12\",\"12:12.3\"]": [
      "Use the changed mole ratio of a buffer pair after a small addition of acid to predict the pH shift",
      "Explain why equal dilution can leave pH nearly unchanged while reducing buffer capacity"
    ],
    "[\"9ch0\",\"14\",\"14\",\"14:14.2\"]": [
      "Compare a prediction from standard potentials with observations and identify kinetic limitations",
      "Decide which half-cell is the anode without assuming the order given in the question"
    ],
    "[\"9ch0\",\"16\",\"16\",\"16:16.1\"]": [
      "Use matched pairs of initial-rate measurements to infer reaction order",
      "Work out units of k from the overall reaction order and check by substitution"
    ]
  },
  "a-level/mathematics/ocr-b": {
    "[\"h640\",\"1\",\"1:2\",\"1:2:P2.2\"]": [
      "Relate the sign of the discriminant to real roots",
      "Find a parameter range for a stated number of intersections"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.1\"]": [
      "Set up the difference quotient and simplify before taking the limit",
      "Distinguish the derivative at a point from the derivative function"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.2\"]": [
      "Identify the outer and inner functions before applying the chain rule",
      "Combine the product or quotient rule with a composite derivative"
    ],
    "[\"h640\",\"1\",\"1:9\",\"1:9:P9.6\"]": [
      "Choose a substitution and transform the limits in a definite integral",
      "Select the differentiated factor for integration by parts and check by differentiation"
    ],
    "[\"h640\",\"2\",\"2:5\",\"2:5:M5.1\"]": [
      "Draw a labelled force diagram",
      "Resolve perpendicular components and use zero resultant for equilibrium"
    ]
  },
  "a-level/further-mathematics/ocr-b": {
    "[\"h645\",\"Y420\",\"Y420:3\",\"Y420:3~C3.4:4\"]": [
      "Calculate a determinant and identify a singular matrix",
      "Use the inverse to solve simultaneous equations and check by substitution"
    ],
    "[\"h645\",\"Y420\",\"Y420:1\",\"Y420:1~C1.2:2\"]": [
      "State and verify the base case",
      "Use a clear induction hypothesis to establish the next case",
      "Conclude the statement for the specified integer domain"
    ],
    "[\"h645\",\"Y421\",\"Y421:4\",\"Y421:4~M4.1:1\"]": [
      "Use signed momenta and impulse in a one-dimensional collision",
      "Relate impulse to change of momentum and check directions"
    ],
    "[\"h645\",\"Y431\",\"Y431:4\",\"Y431:4~M4.1:1\"]": [
      "Use signed momenta and impulse in a one-dimensional collision",
      "Relate impulse to change of momentum and check directions"
    ],
    "[\"h645\",\"Y421\",\"Y421:7\",\"Y421:7~M5.3:3\"]": [
      "Choose an element and express its mass with the appropriate density",
      "Take moments using consistent coordinate origins",
      "Check whether symmetry fixes a coordinate before integrating"
    ],
    "[\"h645\",\"Y421\",\"Y421:2\",\"Y421:2~M2.2:2\"]": [
      "Distinguish actual friction from its limiting value",
      "Resolve forces and apply the limiting-friction condition only where justified"
    ],
    "[\"h645\",\"Y431\",\"Y431:2\",\"Y431:2~M2.2:2\"]": [
      "Distinguish actual friction from its limiting value",
      "Resolve forces and apply the limiting-friction condition only where justified"
    ]
  },
  "gcse/english-language/aqa": {
    "[\"aqa-8700\",\"specification-topics\",\"1.1\"]": [
      "Select explicit details and infer implied information",
      "Explain how a particular language choice shapes a reader’s impression",
      "Explain how the focus of an extract changes across its structure",
      "Evaluate a statement about the extract with precise textual references"
    ],
    "[\"aqa-8700\",\"specification-topics\",\"2.2\"]": [
      "Match form, tone and register to purpose and audience",
      "Organise ideas into a sustained viewpoint",
      "Check punctuation, spelling and sentence control independently of content"
    ]
  },
  "gcse/english-literature/aqa": {
    "[\"aqa-8702\",\"specification-topics\",\"1A\"]": [
      "Build an argument from the extract and elsewhere in the play",
      "Analyse the effects of language, form and structure",
      "Connect relevant context to the interpretation rather than listing facts"
    ],
    "[\"aqa-8702\",\"specification-topics\",\"2C\"]": [
      "Explain how one unseen poem presents its subject or theme",
      "Compare how poetic methods create effects across two unseen poems"
    ]
  },
  "gcse/geography/aqa": {
    "[\"aqa-8035\",\"3.1.1\",\"3.1.1\"]": [
      "Relate contrasting plate boundaries to the hazards they produce",
      "Compare the primary and secondary effects in two earthquake case studies",
      "Distinguish monitoring, prediction, protection and planning",
      "Explain the stages of tropical storm formation"
    ],
    "[\"aqa-8035\",\"3.1.3\",\"3.1.3\"]": [
      "Explain how erosion, transport and deposition shape your chosen landscape",
      "Use a named UK example to assess the trade-offs of a management strategy"
    ],
    "[\"aqa-8035\",\"3.2.2\",\"3.2.2\"]": [
      "Compare development indicators and explain their limitations",
      "Explain how a named low-income or newly emerging economy is changing"
    ],
    "[\"aqa-8035\",\"3.3.2\",\"3.3.2\"]": [
      "Justify a sampling approach for a fieldwork enquiry",
      "Select an appropriate graph or map for field data",
      "Evaluate evidence, limitations and improvements before drawing a conclusion"
    ],
    "[\"aqa-8035\",\"3.4\",\"3.4~3.4.1:1\"]": [
      "Use four- and six-figure grid references accurately",
      "Estimate distance and relief from map scale and contours"
    ]
  },
  "gcse/history/aqa": {
    "[\"aqa-8145\",\"option-1\",\"option-1:2\"]": [
      "Explain why the Weimar Republic faced difficulties after the First World War",
      "Compare short- and long-term reasons for the Nazi rise to power",
      "Explain how Nazi rule affected contrasting groups in German society"
    ],
    "[\"aqa-8145\",\"option-2\",\"option-2:2\"]": [
      "Compare the peacemakers’ aims with the terms agreed at Versailles",
      "Assess the League’s responses to Manchuria and Abyssinia",
      "Explain how an event such as the Munich Agreement contributed to escalating tension"
    ],
    "[\"aqa-8145\",\"option-3\",\"option-3:1\"]": [
      "Compare change and continuity in approaches to disease across named periods",
      "Explain how government, science or communication supported a specific change in public health"
    ],
    "[\"aqa-8145\",\"option-4\",\"option-4:1\"]": [
      "Explain the roles of castles and land redistribution in establishing control",
      "Connect the historic environment studied to the political or social conditions of Norman England"
    ]
  },
  "gcse/statistics/edexcel": {
    "[\"f\",\"specification-topics\",\"1\"]": [
      "Distinguish a population from a sampling frame and sample",
      "Choose a representative sampling method and identify possible bias",
      "Improve a leading, ambiguous or overlapping questionnaire item"
    ],
    "[\"h\",\"specification-topics\",\"1\"]": [
      "Distinguish a population from a sampling frame and sample",
      "Choose a representative sampling method and identify possible bias",
      "Improve a leading, ambiguous or overlapping questionnaire item"
    ],
    "[\"f\",\"specification-topics\",\"2\"]": [
      "Choose a graph appropriate to the type of variable",
      "Compare centre and spread using suitable summary statistics",
      "Distinguish association from a causal conclusion"
    ],
    "[\"h\",\"specification-topics\",\"2\"]": [
      "Choose a graph appropriate to the type of variable",
      "Compare centre and spread using suitable summary statistics",
      "Distinguish association from a causal conclusion"
    ]
  },
  "gcse/computer-science/aqa": {
    "[\"aqa-8525\",\"3.1\",\"3.1~3.1.1:1\"]": [
      "Write a short algorithm using sequence, selection and iteration",
      "Trace each variable through an algorithm with a given input",
      "Test an algorithm against typical and boundary data"
    ],
    "[\"aqa-8525\",\"3.1\",\"3.1~3.1.3:3\"]": [
      "Trace a linear search using a fixed example",
      "Explain why a binary search requires ordered data",
      "Compare the number of comparisons for a given target"
    ],
    "[\"aqa-8525\",\"3.2\",\"3.2~3.2.1:1\"]": [
      "Choose suitable types for counts, decisions and text",
      "Distinguish integer division or conversion from decimal arithmetic"
    ],
    "[\"aqa-8525\",\"3.3\",\"3.3~3.3.2:2\"]": [
      "Convert a binary value to decimal using place value",
      "Convert between binary and hexadecimal by grouping bits"
    ]
  },
  "gcse/computer-science/ocr": {
    "[\"gcse\",\"7\",\"7~2.1.2:2\"]": [
      "Write a short algorithm using sequence, selection and iteration",
      "Trace each variable through an algorithm with a given input",
      "Test an algorithm against typical and boundary data"
    ],
    "[\"gcse\",\"7\",\"7~2.1.3:3\"]": [
      "Trace a linear search using a fixed example",
      "Explain why a binary search requires ordered data",
      "Compare the number of comparisons for a given target"
    ],
    "[\"gcse\",\"8\",\"8~2.2.2:1\"]": [
      "Choose suitable types for counts, decisions and text",
      "Distinguish integer division or conversion from decimal arithmetic"
    ],
    "[\"gcse\",\"2\",\"2~1.2.1:1\"]": [
      "Explain why RAM is volatile and ROM is not",
      "Describe why cache can reduce the time a processor waits for data"
    ]
  },
  "gcse/biology/ocr-a": {
    "[\"foundation\",\"specification-topics\",\"B1\"]": [
      "Explain enzyme activity in terms of an active site and specificity",
      "Distinguish the roles of photosynthesis and respiration",
      "Calculate magnification from an image and an actual size"
    ],
    "[\"foundation\",\"specification-topics\",\"B2\"]": [
      "Use surface area to volume ratio to explain the need for exchange surfaces",
      "Explain how an exchange surface maintains a steep diffusion gradient"
    ],
    "[\"foundation\",\"specification-topics\",\"B5\"]": [
      "Use a genetic cross to predict phenotypes",
      "Distinguish genetic variation from environmental variation",
      "Explain natural selection as differential survival and reproduction"
    ]
  },
  "gcse/chemistry/edexcel": {
    "[\"f\",\"1\",\"1:2\"]": [
      "Use a dot-and-cross diagram to explain electron transfer or sharing",
      "Use structure and bonding to explain differences in electrical conductivity"
    ],
    "[\"h\",\"1\",\"1:2\"]": [
      "Use a dot-and-cross diagram to explain electron transfer or sharing",
      "Use structure and bonding to explain differences in electrical conductivity"
    ],
    "[\"f\",\"2\",\"2:2\"]": [
      "Choose filtration, crystallisation, distillation or chromatography for a specified mixture",
      "Use a chromatogram to calculate an Rf value and compare samples"
    ],
    "[\"h\",\"2\",\"2:2\"]": [
      "Choose filtration, crystallisation, distillation or chromatography for a specified mixture",
      "Use a chromatogram to calculate an Rf value and compare samples"
    ],
    "[\"f\",\"7\",\"7:1\"]": [
      "Explain the effect of a change in conditions using collision theory",
      "Compare rates and final amounts from reaction graphs"
    ],
    "[\"h\",\"7\",\"7:1\"]": [
      "Explain the effect of a change in conditions using collision theory",
      "Compare rates and final amounts from reaction graphs"
    ]
  },
  "gcse/physics/edexcel": {
    "[\"f\",\"2\",\"2:1\"]": [
      "Find speed from the gradient of a distance–time graph",
      "Find acceleration and distance from a velocity–time graph",
      "Convert between common units before substituting into an equation"
    ],
    "[\"h\",\"2\",\"2:1\"]": [
      "Find speed from the gradient of a distance–time graph",
      "Find acceleration and distance from a velocity–time graph",
      "Convert between common units before substituting into an equation"
    ],
    "[\"f\",\"3\",\"3:1\"]": [
      "Identify the start and end stores in a given transfer",
      "Use conservation of energy to account for dissipated energy"
    ],
    "[\"h\",\"3\",\"3:1\"]": [
      "Identify the start and end stores in a given transfer",
      "Use conservation of energy to account for dissipated energy"
    ],
    "[\"f\",\"10\",\"10:1\"]": [
      "Apply current and potential difference rules to series and parallel circuits",
      "Select the correct position for an ammeter and voltmeter"
    ],
    "[\"h\",\"10\",\"10:1\"]": [
      "Apply current and potential difference rules to series and parallel circuits",
      "Select the correct position for an ammeter and voltmeter"
    ],
    "[\"f\",\"6\",\"6:2\"]": [
      "Extract half-life from count-rate or activity data",
      "Explain why decay of individual nuclei cannot be predicted"
    ],
    "[\"h\",\"6\",\"6:2\"]": [
      "Extract half-life from count-rate or activity data",
      "Explain why decay of individual nuclei cannot be predicted"
    ]
  },
  "igcse/biology/cambridge": {
    "[\"0970-extended\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features",
      "Use a description of reproduction to decide whether two organisms meet the species definition"
    ],
    "[\"0970-core\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features",
      "Use a description of reproduction to decide whether two organisms meet the species definition"
    ],
    "[\"0610-extended\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features",
      "Use a description of reproduction to decide whether two organisms meet the species definition"
    ],
    "[\"0610-core\",\"1\",\"1\"]": [
      "Identify each characteristic of life from an unfamiliar example",
      "Use a dichotomous key to identify an organism from observable features",
      "Use a description of reproduction to decide whether two organisms meet the species definition"
    ],
    "[\"0970-extended\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0970-core\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0610-extended\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0610-core\",\"19\",\"19~19.1:1\"]": [
      "Identify trophic levels in a food chain or food web",
      "Explain why less energy is available at higher trophic levels"
    ],
    "[\"0970-extended\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0970-core\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0610-extended\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0610-core\",\"20\",\"20\"]": [
      "Explain how habitat destruction affects biodiversity",
      "Evaluate a conservation measure against a named threat"
    ],
    "[\"0610-core\",\"2\",\"2\"]": [
      "Find actual cell size in millimetres from a measured image and its magnification",
      "Distinguish a bacterial plasmid from the main circular DNA on a diagram"
    ],
    "[\"0610-core\",\"3\",\"3\"]": [
      "Predict the net movement of a dissolved substance when the concentration gradient is reversed",
      "Predict whether a piece of potato gains or loses water in a more concentrated solution"
    ],
    "[\"0610-core\",\"4\",\"4\"]": [
      "Choose the correct food test to distinguish starch from reducing sugar",
      "Explain which observation in the emulsion test indicates lipid"
    ],
    "[\"0610-core\",\"5\",\"5\"]": [
      "Read the optimum temperature from a graph and explain why the rate falls at higher temperatures"
    ],
    "[\"0610-core\",\"6\",\"6\"]": [
      "Use a variegated leaf starch-test result to link chlorophyll to photosynthesis",
      "Identify the reactants and products in the word equation for photosynthesis"
    ],
    "[\"0610-core\",\"7\",\"7\"]": [
      "Follow food through the alimentary canal and identify where absorption occurs",
      "Distinguish mechanical digestion from chemical digestion using a named example"
    ],
    "[\"0610-core\",\"8\",\"8\"]": [
      "Identify xylem in a stem cross-section and trace the route water takes to a leaf"
    ],
    "[\"0610-core\",\"9\",\"9\"]": [
      "Trace a red blood cell from the body through both sides of the heart and the lungs",
      "Explain why valves matter when pressure changes during a heartbeat"
    ],
    "[\"0610-core\",\"10\",\"10\"]": [
      "Distinguish a pathogen from the disease it causes",
      "Match a physical or chemical defence to how it helps keep pathogens out"
    ],
    "[\"0610-core\",\"11\",\"11\"]": [
      "Identify the lungs, diaphragm and ribs from a diagram of the thorax",
      "Compare the oxygen and carbon dioxide content of inhaled and exhaled air"
    ],
    "[\"0610-core\",\"13\",\"13\"]": [
      "Distinguish excretion from egestion using a product removed by the kidneys"
    ],
    "[\"0610-core\",\"12\",\"12~12.2:1\"]": [
      "Use the word equation to distinguish the inputs and outputs of aerobic respiration"
    ],
    "[\"0610-core\",\"12\",\"12~12.3:2\"]": [
      "Compare the products of anaerobic respiration in yeast and muscle cells"
    ],
    "[\"0610-core\",\"14\",\"14~14.3:2\"]": [
      "Recognise an example of hormone action and identify what carries the signal"
    ],
    "[\"0610-core\",\"16\",\"16~16.3:3\"]": [
      "Use flower features to infer whether its pollen is carried by insects or wind"
    ],
    "[\"0610-core\",\"17\",\"17~17.4:4\"]": [
      "Use a Punnett square to predict offspring proportions from given parental alleles"
    ],
    "[\"0610-core\",\"18\",\"18~18.1:1\"]": [
      "Classify variation shown in two datasets as continuous or discontinuous"
    ],
    "[\"0610-core\",\"19\",\"19~19.2:2\"]": [
      "Use arrows in a food web to trace the direction of energy transfer"
    ],
    "[\"0610-extended\",\"2\",\"2\"]": [
      "Find actual cell size in millimetres from a measured image and its magnification",
      "Distinguish a bacterial plasmid from the main circular DNA on a diagram",
      "Calculate magnification when image and actual size are given in different units"
    ],
    "[\"0610-extended\",\"3\",\"3\"]": [
      "Predict the net movement of a dissolved substance when the concentration gradient is reversed",
      "Predict whether a piece of potato gains or loses water in a more concentrated solution"
    ],
    "[\"0610-extended\",\"4\",\"4\"]": [
      "Choose the correct food test to distinguish starch from reducing sugar",
      "Explain which observation in the emulsion test indicates lipid"
    ],
    "[\"0610-extended\",\"5\",\"5\"]": [
      "Read the optimum temperature from a graph and explain why the rate falls at higher temperatures"
    ],
    "[\"0610-extended\",\"6\",\"6\"]": [
      "Use a variegated leaf starch-test result to link chlorophyll to photosynthesis",
      "Identify the reactants and products in the word equation for photosynthesis",
      "Explain which factor limits photosynthesis when increasing light no longer increases the rate"
    ],
    "[\"0610-extended\",\"7\",\"7\"]": [
      "Follow food through the alimentary canal and identify where absorption occurs",
      "Distinguish mechanical digestion from chemical digestion using a named example"
    ],
    "[\"0610-extended\",\"8\",\"8\"]": [
      "Identify xylem in a stem cross-section and trace the route water takes to a leaf"
    ],
    "[\"0610-extended\",\"9\",\"9\"]": [
      "Trace a red blood cell from the body through both sides of the heart and the lungs",
      "Explain why valves matter when pressure changes during a heartbeat"
    ],
    "[\"0610-extended\",\"10\",\"10\"]": [
      "Distinguish a pathogen from the disease it causes",
      "Match a physical or chemical defence to how it helps keep pathogens out"
    ],
    "[\"0610-extended\",\"11\",\"11\"]": [
      "Identify the lungs, diaphragm and ribs from a diagram of the thorax",
      "Compare the oxygen and carbon dioxide content of inhaled and exhaled air"
    ],
    "[\"0610-extended\",\"13\",\"13\"]": [
      "Distinguish excretion from egestion using a product removed by the kidneys"
    ],
    "[\"0610-extended\",\"12\",\"12~12.2:1\"]": [
      "Use the word equation to distinguish the inputs and outputs of aerobic respiration"
    ],
    "[\"0610-extended\",\"12\",\"12~12.3:2\"]": [
      "Compare the products of anaerobic respiration in yeast and muscle cells"
    ],
    "[\"0610-extended\",\"14\",\"14~14.3:2\"]": [
      "Recognise an example of hormone action and identify what carries the signal"
    ],
    "[\"0610-extended\",\"16\",\"16~16.3:3\"]": [
      "Use flower features to infer whether its pollen is carried by insects or wind"
    ],
    "[\"0610-extended\",\"17\",\"17~17.4:4\"]": [
      "Use a Punnett square to predict offspring proportions from given parental alleles"
    ],
    "[\"0610-extended\",\"18\",\"18~18.1:1\"]": [
      "Classify variation shown in two datasets as continuous or discontinuous"
    ],
    "[\"0610-extended\",\"19\",\"19~19.2:2\"]": [
      "Use arrows in a food web to trace the direction of energy transfer"
    ],
    "[\"0970-core\",\"2\",\"2\"]": [
      "Find actual cell size in millimetres from a measured image and its magnification",
      "Distinguish a bacterial plasmid from the main circular DNA on a diagram"
    ],
    "[\"0970-core\",\"3\",\"3\"]": [
      "Predict the net movement of a dissolved substance when the concentration gradient is reversed",
      "Predict whether a piece of potato gains or loses water in a more concentrated solution"
    ],
    "[\"0970-core\",\"4\",\"4\"]": [
      "Choose the correct food test to distinguish starch from reducing sugar",
      "Explain which observation in the emulsion test indicates lipid"
    ],
    "[\"0970-core\",\"5\",\"5\"]": [
      "Read the optimum temperature from a graph and explain why the rate falls at higher temperatures"
    ],
    "[\"0970-core\",\"6\",\"6\"]": [
      "Use a variegated leaf starch-test result to link chlorophyll to photosynthesis",
      "Identify the reactants and products in the word equation for photosynthesis"
    ],
    "[\"0970-core\",\"7\",\"7\"]": [
      "Follow food through the alimentary canal and identify where absorption occurs",
      "Distinguish mechanical digestion from chemical digestion using a named example"
    ],
    "[\"0970-core\",\"8\",\"8\"]": [
      "Identify xylem in a stem cross-section and trace the route water takes to a leaf"
    ],
    "[\"0970-core\",\"9\",\"9\"]": [
      "Trace a red blood cell from the body through both sides of the heart and the lungs",
      "Explain why valves matter when pressure changes during a heartbeat"
    ],
    "[\"0970-core\",\"10\",\"10\"]": [
      "Distinguish a pathogen from the disease it causes",
      "Match a physical or chemical defence to how it helps keep pathogens out"
    ],
    "[\"0970-core\",\"11\",\"11\"]": [
      "Identify the lungs, diaphragm and ribs from a diagram of the thorax",
      "Compare the oxygen and carbon dioxide content of inhaled and exhaled air"
    ],
    "[\"0970-core\",\"13\",\"13\"]": [
      "Distinguish excretion from egestion using a product removed by the kidneys"
    ],
    "[\"0970-core\",\"12\",\"12~12.2:1\"]": [
      "Use the word equation to distinguish the inputs and outputs of aerobic respiration"
    ],
    "[\"0970-core\",\"12\",\"12~12.3:2\"]": [
      "Compare the products of anaerobic respiration in yeast and muscle cells"
    ],
    "[\"0970-core\",\"14\",\"14~14.3:2\"]": [
      "Recognise an example of hormone action and identify what carries the signal"
    ],
    "[\"0970-core\",\"16\",\"16~16.3:3\"]": [
      "Use flower features to infer whether its pollen is carried by insects or wind"
    ],
    "[\"0970-core\",\"17\",\"17~17.4:4\"]": [
      "Use a Punnett square to predict offspring proportions from given parental alleles"
    ],
    "[\"0970-core\",\"18\",\"18~18.1:1\"]": [
      "Classify variation shown in two datasets as continuous or discontinuous"
    ],
    "[\"0970-core\",\"19\",\"19~19.2:2\"]": [
      "Use arrows in a food web to trace the direction of energy transfer"
    ],
    "[\"0970-extended\",\"2\",\"2\"]": [
      "Find actual cell size in millimetres from a measured image and its magnification",
      "Distinguish a bacterial plasmid from the main circular DNA on a diagram",
      "Calculate magnification when image and actual size are given in different units"
    ],
    "[\"0970-extended\",\"3\",\"3\"]": [
      "Predict the net movement of a dissolved substance when the concentration gradient is reversed",
      "Predict whether a piece of potato gains or loses water in a more concentrated solution"
    ],
    "[\"0970-extended\",\"4\",\"4\"]": [
      "Choose the correct food test to distinguish starch from reducing sugar",
      "Explain which observation in the emulsion test indicates lipid"
    ],
    "[\"0970-extended\",\"5\",\"5\"]": [
      "Read the optimum temperature from a graph and explain why the rate falls at higher temperatures"
    ],
    "[\"0970-extended\",\"6\",\"6\"]": [
      "Use a variegated leaf starch-test result to link chlorophyll to photosynthesis",
      "Identify the reactants and products in the word equation for photosynthesis",
      "Explain which factor limits photosynthesis when increasing light no longer increases the rate"
    ],
    "[\"0970-extended\",\"7\",\"7\"]": [
      "Follow food through the alimentary canal and identify where absorption occurs",
      "Distinguish mechanical digestion from chemical digestion using a named example"
    ],
    "[\"0970-extended\",\"8\",\"8\"]": [
      "Identify xylem in a stem cross-section and trace the route water takes to a leaf"
    ],
    "[\"0970-extended\",\"9\",\"9\"]": [
      "Trace a red blood cell from the body through both sides of the heart and the lungs",
      "Explain why valves matter when pressure changes during a heartbeat"
    ],
    "[\"0970-extended\",\"10\",\"10\"]": [
      "Distinguish a pathogen from the disease it causes",
      "Match a physical or chemical defence to how it helps keep pathogens out"
    ],
    "[\"0970-extended\",\"11\",\"11\"]": [
      "Identify the lungs, diaphragm and ribs from a diagram of the thorax",
      "Compare the oxygen and carbon dioxide content of inhaled and exhaled air"
    ],
    "[\"0970-extended\",\"13\",\"13\"]": [
      "Distinguish excretion from egestion using a product removed by the kidneys"
    ],
    "[\"0970-extended\",\"12\",\"12~12.2:1\"]": [
      "Use the word equation to distinguish the inputs and outputs of aerobic respiration"
    ],
    "[\"0970-extended\",\"12\",\"12~12.3:2\"]": [
      "Compare the products of anaerobic respiration in yeast and muscle cells"
    ],
    "[\"0970-extended\",\"14\",\"14~14.3:2\"]": [
      "Recognise an example of hormone action and identify what carries the signal"
    ],
    "[\"0970-extended\",\"16\",\"16~16.3:3\"]": [
      "Use flower features to infer whether its pollen is carried by insects or wind"
    ],
    "[\"0970-extended\",\"17\",\"17~17.4:4\"]": [
      "Use a Punnett square to predict offspring proportions from given parental alleles"
    ],
    "[\"0970-extended\",\"18\",\"18~18.1:1\"]": [
      "Classify variation shown in two datasets as continuous or discontinuous"
    ],
    "[\"0970-extended\",\"19\",\"19~19.2:2\"]": [
      "Use arrows in a food web to trace the direction of energy transfer"
    ]
  },
  "igcse/chemistry/cambridge": {
    "[\"0971-extended\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0971-core\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0620-extended\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0620-core\",\"1\",\"1\"]": [
      "Explain differences between solid, liquid and gas using particle arrangement and movement",
      "Relate heating and cooling to changes of state"
    ],
    "[\"0971-extended\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0971-core\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0620-extended\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ],
    "[\"0620-core\",\"2\",\"2\"]": [
      "Use proton and nucleon numbers to deduce particles in an atom",
      "Distinguish a pure element, compound and mixture from a particle diagram"
    ]
  },
  "igcse/physics/cambridge": {
    "[\"0972-extended\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0972-core\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0625-extended\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0625-core\",\"specification-topics\",\"1\"]": [
      "Calculate speed using distance and time",
      "Use a speed–time graph to distinguish constant speed, acceleration and deceleration",
      "Calculate pressure from perpendicular force and area"
    ],
    "[\"0972-extended\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0972-core\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0625-extended\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ],
    "[\"0625-core\",\"specification-topics\",\"4\"]": [
      "Use current, potential difference and resistance for a simple circuit",
      "Use magnetic field lines to represent the field around a bar magnet"
    ]
  },
  "igcse/mathematics/cambridge": {
    "[\"0980-extended\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0980-core\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0580-extended\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ],
    "[\"0580-core\",\"specification-topics\",\"1\"]": [
      "Calculate with signed fractions and decimals",
      "Compare prices using percentage change or unit cost",
      "Choose and justify the accuracy of a rounded result"
    ]
  },
  "a-level/mathematics/aqa": {
    "[\"aqa-7357\",\"specification-topics\",\"G\"]": [
      "Use the chain rule when a variable is defined implicitly",
      "Calculate dy/dx from two derivatives with respect to a parameter",
      "Distinguish a stationary point from a point with undefined gradient"
    ],
    "[\"aqa-7357\",\"specification-topics\",\"H\"]": [
      "Choose substitution or integration by parts and check the result by differentiating",
      "Separate regions above and below the axis when calculating a total area"
    ],
    "[\"aqa-7357\",\"specification-topics\",\"K\"]": [
      "Distinguish a census from a sample and explain possible bias",
      "Choose and justify a sampling method for a stated population"
    ]
  },
  "a-level/mathematics/edexcel": {
    "[\"9MA0\",\"pure\",\"pure:differentiation\",\"pure:differentiation~implicit-and-parametric-differentiation:5\"]": [
      "Use the chain rule when a variable is defined implicitly",
      "Calculate dy/dx from two derivatives with respect to a parameter",
      "Distinguish a stationary point from a point with undefined gradient"
    ],
    "[\"9MA0\",\"pure\",\"pure:integration\",\"pure:integration~integration-by-substitution:4\"]": [
      "Recognise a suitable composite expression and its derivative",
      "Change either the limits or the variable back, but not both"
    ],
    "[\"9MA0\",\"statistics\",\"statistics:statistical sampling\",\"statistics:statistical sampling~sampling-methods:2\"]": [
      "Explain how to obtain a stratified or systematic sample",
      "Compare opportunity and random sampling in a concrete situation"
    ]
  },
  "a-level/psychology/aqa": {
    "[\"aqa-7182\",\"2\",\"2\"]": [
      "Compare the multistore and working memory models",
      "Apply one explanation for forgetting to a scenario",
      "Evaluate an explanation of eyewitness accuracy using research evidence"
    ],
    "[\"aqa-7182\",\"1\",\"1\"]": [
      "Distinguish compliance, identification and internalisation",
      "Explain informational and normative influence in a scenario",
      "Evaluate research into conformity or obedience using study evidence"
    ],
    "[\"aqa-7182\",\"7\",\"7~4.2.3.2:2\"]": [
      "Choose descriptive statistics suited to the type of data",
      "Read a scattergraph and distinguish correlation from causation",
      "Interpret significance without treating it as a measure of effect size"
    ]
  },
  "a-level/psychology/ocr": {
    "[\"ocr-h567\",\"1\",\"1:2\"]": [
      "Operationalise an independent and dependent variable",
      "Choose a design and explain how to control a specific confound"
    ],
    "[\"ocr-h567\",\"1\",\"1:4\"]": [
      "Identify predictor and outcome variables",
      "Interpret direction and strength without inferring causation"
    ],
    "[\"ocr-h569\",\"1\",\"1\"]": [
      "Compare experimental and non-experimental methods",
      "Select and justify a sampling method for a stated research question"
    ]
  },
  "a-level/psychology/edexcel": {
    "[\"9ps0\",\"1\",\"1~1.3:3\"]": [
      "Summarise the procedure and results of the study on obedience",
      "Use evidence from the study to evaluate one conclusion about obedience"
    ],
    "[\"9ps0\",\"9\",\"9\"]": [
      "Select research evidence directly relevant to a named debate",
      "Compare methodological strengths and limitations before reaching a judgement"
    ]
  },
  "level-2/further-maths/aqa": {
    "[\"aqa-8365\",\"1\",\"1:1\"]": [
      "Simplify an expression combining surds without decimal approximation",
      "Use exact trigonometric values when an angle is standard"
    ],
    "[\"aqa-8365\",\"4\",\"4:2\"]": [
      "Find the tangent gradient using the derivative at the stated point",
      "Use the negative reciprocal for a perpendicular normal and form its equation"
    ],
    "[\"aqa-8365\",\"5\",\"5:1\"]": [
      "Multiply compatible matrices in the stated order",
      "Use the product to represent successive transformations and check the order"
    ]
  },
  "gcse/mathematics/aqa": {
    "[\"aqa-8300\",\"1\",\"1~structure-and-calculation:1\"]": [
      "Use prime factorisation to determine HCF and LCM",
      "Compare values written in standard form"
    ],
    "[\"aqa-8300\",\"1\",\"1~fractions-decimals-and-percentages:2\"]": [
      "Convert a terminating decimal into a simplified fraction",
      "Calculate the original price before a percentage increase"
    ],
    "[\"aqa-8300\",\"1\",\"1~measures-and-accuracy:3\"]": [
      "Write an error interval for a measurement rounded to a stated precision",
      "Compare maximum and minimum possible values for a rounded measurement"
    ],
    "[\"aqa-8300\",\"2\",\"2~notation-vocabulary-and-manipulation:1\"]": [
      "Factorise a quadratic and expand to check the result",
      "Make a different variable the subject of a formula"
    ],
    "[\"aqa-8300\",\"2\",\"2~graphs:2\"]": [
      "Find the gradient and intercept from two points on a line",
      "Interpret gradient and area in a distance or velocity graph as appropriate"
    ],
    "[\"aqa-8300\",\"2\",\"2~solving-equations-and-inequalities:3\"]": [
      "Solve simultaneous linear equations and explain the point of intersection",
      "Represent a linear inequality on a number line"
    ],
    "[\"aqa-8300\",\"2\",\"2~sequences:4\"]": [
      "Find and use the nth term of a linear sequence",
      "Test whether a value belongs to a stated sequence"
    ],
    "[\"aqa-8300\",\"3\",\"3~ratio-and-scale:1\"]": [
      "Divide a quantity in a given ratio",
      "Convert between dimensions on a scale drawing and real distances"
    ],
    "[\"aqa-8300\",\"3\",\"3~proportion-and-change:2\"]": [
      "Construct a direct proportion equation from a pair of values",
      "Calculate compound percentage change over several periods"
    ],
    "[\"aqa-8300\",\"4\",\"4~properties-and-constructions:1\"]": [
      "Use a perpendicular bisector to construct a region satisfying two constraints",
      "Explain an angle calculation using named geometric facts"
    ],
    "[\"aqa-8300\",\"4\",\"4~mensuration-and-calculation:2\"]": [
      "Choose between Pythagoras and trigonometry in a right-angled problem",
      "Calculate an arc length or sector area from its fraction of a circle"
    ],
    "[\"aqa-8300\",\"4\",\"4~vectors:3\"]": [
      "Describe a route as a sum of scaled vectors",
      "Use vectors to justify that points are collinear"
    ],
    "[\"aqa-8300\",\"5\",\"5~probability-models:1\"]": [
      "Compare experimental relative frequency with theoretical probability",
      "Identify all outcomes in a systematic sample space"
    ],
    "[\"aqa-8300\",\"5\",\"5~combined-events:2\"]": [
      "Complete a tree for dependent events and calculate a path probability",
      "Use a Venn diagram to distinguish a union from an intersection"
    ],
    "[\"aqa-8300\",\"6\",\"6~collecting-and-displaying-data:1\"]": [
      "Choose an appropriate graph for the data type",
      "Explain why a particular sampling method may produce bias"
    ],
    "[\"aqa-8300\",\"6\",\"6~summarising-data:2\"]": [
      "Compare two distributions using a measure of centre and spread",
      "Estimate a mean from grouped frequencies and explain why it is an estimate"
    ]
  },
  "gcse/business/aqa": {
    "[\"aqa-8132\",\"1\",\"1~3.1.2:2\"]": [
      "Compare sole trader and limited company ownership for a named business",
      "Explain how limited liability affects an owner’s decision"
    ],
    "[\"aqa-8132\",\"1\",\"1~3.1.4:4\"]": [
      "Explain a conflict between two stakeholder groups in a business decision",
      "Judge which stakeholder is affected most using the case evidence"
    ],
    "[\"aqa-8132\",\"3\",\"3~3.3.1:1\"]": [
      "Recommend job or flow production for a given product and market",
      "Explain a possible benefit and risk of just-in-time stock control"
    ],
    "[\"aqa-8132\",\"3\",\"3~3.3.2:2\"]": [
      "Compare suppliers on price, quality and reliability rather than price alone"
    ],
    "[\"aqa-8132\",\"3\",\"3~3.3.3:3\"]": [
      "Distinguish quality control from quality assurance",
      "Link poor quality to costs and repeat customers"
    ],
    "[\"aqa-8132\",\"4\",\"4~3.4.3:3\"]": [
      "Compare a financial incentive with a non-financial way to motivate employees",
      "Explain how motivation might affect productivity"
    ],
    "[\"aqa-8132\",\"4\",\"4~3.4.4:4\"]": [
      "Compare on-the-job and off-the-job training for a specific role"
    ],
    "[\"aqa-8132\",\"5\",\"5~3.5.2:2\"]": [
      "Identify a target segment and explain how it affects the marketing decision"
    ],
    "[\"aqa-8132\",\"5\",\"5~3.5.3:3\"]": [
      "Compare primary and secondary research for a specific decision",
      "Explain how an unrepresentative sample can distort a conclusion"
    ],
    "[\"aqa-8132\",\"6\",\"6~3.6.1:1\"]": [
      "Choose a source of finance for a particular purpose and justify its suitability"
    ],
    "[\"aqa-8132\",\"6\",\"6~3.6.2:2\"]": [
      "Calculate net cash flow and update the closing balance",
      "Explain why a profitable business can still run short of cash"
    ],
    "[\"aqa-8132\",\"6\",\"6~3.6.3:3\"]": [
      "Calculate contribution and identify the break-even output",
      "Read the margin of safety from a break-even chart"
    ],
    "[\"aqa-8132\",\"6\",\"6~3.6.4:4\"]": [
      "Calculate and interpret a profit margin from figures",
      "Explain why two businesses with equal revenue can differ in profitability"
    ]
  },
  "a-level/economics/aqa": {
    "[\"aqa-7136\",\"specification-topics\",\"1\"]": [
      "Use a production possibility diagram to illustrate opportunity cost",
      "Distinguish positive claims from normative judgements"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"2\"]": [
      "Explain how bounded rationality can lead to a decision that departs from the standard model",
      "Compare a nudge with a financial incentive"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"3\"]": [
      "Explain how a demand or supply shift changes equilibrium price and quantity",
      "Use an elasticity estimate to predict the effect of a price change on total revenue"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"4\"]": [
      "Calculate marginal cost from total cost and output data",
      "Distinguish economies of scale from diminishing returns"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"5\"]": [
      "Use a monopoly diagram to identify profit-maximising output and price",
      "Explain why contestability depends on entry and exit barriers rather than a firm count alone"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"6\"]": [
      "Explain why labour demand is derived demand",
      "Compare a minimum wage in competitive and monopsonistic labour markets"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"7\"]": [
      "Distinguish income from wealth in evidence about inequality",
      "Compare measures of absolute and relative poverty"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"8\"]": [
      "Draw a negative externality diagram and identify the welfare loss",
      "Compare regulation and an indirect tax for the same market failure"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"9\"]": [
      "Distinguish real GDP growth from nominal GDP growth",
      "Explain a limitation of unemployment or inflation statistics"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"10\"]": [
      "Trace how an injection can affect national income through the multiplier",
      "Distinguish movement along aggregate demand from a shift of the curve"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"11\"]": [
      "Compare the causes and policy implications of demand-pull and cost-push inflation",
      "Explain why unemployment and inflation may move differently across the economic cycle"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"12\"]": [
      "Trace how a policy interest-rate change can affect spending, investment and exchange rates",
      "Explain how quantitative easing may influence bond yields"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"13\"]": [
      "Distinguish a budget deficit from the national debt",
      "Compare a fiscal stimulus with a supply-side response to weak growth"
    ],
    "[\"aqa-7136\",\"specification-topics\",\"14\"]": [
      "Use opportunity-cost data to identify comparative advantage",
      "Explain why a depreciation might initially worsen a trade balance"
    ]
  }
} satisfies Record<string, Record<string, readonly string[]>>;

function skillKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function learningChecklistSkills(route: string, parent: readonly string[]) {
  const course = (enrichment as Record<string, Record<string, readonly string[]>>)[route];
  return (course?.[JSON.stringify(parent)] ?? []).map(title => ({
    key: JSON.stringify([...parent, "skill:" + skillKey(title)]), title,
  }));
}

export function enrichedChecklistRoutes() { return Object.keys(enrichment); }
