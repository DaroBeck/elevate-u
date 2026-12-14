// Independently written questions. The first choice is correct in this source;
// the player displays a reproducibly shuffled order.
export type Original = readonly [prompt:string, correct:string, distractor1:string, distractor2:string, distractor3:string, why:string];
type Bank = readonly [readonly Original[], readonly Original[]];
const bank:Readonly<Record<string,Bank>> = {
  mathematics: [[
    ["What is 15% of 240?","36","16","24","48","10% is 24 and 5% is 12, so 15% is 36."],
    ["Solve 5x − 7 = 18.","5","2.2","4","6.5","Add 7 to get 5x = 25, then divide by 5."],
    ["Write 0.375 as a fraction in its simplest form.","3/8","3/5","5/8","15/16","0.375 = 375/1000; divide both terms by 125."],
  ],[
    ["A price falls by 20% then rises by 15% to £92. What was the original price?","£100","£97","£105","£115","The multipliers give 0.8 × 1.15 = 0.92. Divide £92 by 0.92."],
    ["A bag contains 4 red and 5 blue counters. Two are drawn without replacement. What is the probability they have different colours?","5/9","20/81","1/2","4/9","Add red then blue and blue then red: 2 × (4/9) × (5/8) = 5/9."],
    ["If x + y = 9 and xy = 14, what is x² + y²?","53","67","81","109","Use x² + y² = (x + y)² − 2xy = 81 − 28."],
  ]],
  "advanced-maths": [[
    ["Differentiate 3x⁴ − 2x² with respect to x.","12x³ − 4x","7x³ − 4x","12x⁴ − 4x²","12x³ − 2x","Multiply each term by its power, then reduce the power by one."],
    ["Evaluate log₂(32).","5","4","8","16","2 raised to the fifth power is 32."],
    ["What is the discriminant of 2x² − 5x + 3?","1","49","−1","25","b² − 4ac = 25 − 24 = 1."],
  ],[
    ["For x > 0, differentiate x² ln x.","2x ln x + x","2x ln x","x² + 2x","2x ln x + 1/x","Use the product rule: 2x ln x + x²(1/x)."],
    ["A sequence has u₁ = 4 and uₙ₊₁ = 0.5uₙ + 3. What is its limit?","6","3","4","12","At the limit L, solve L = 0.5L + 3. The multiplier 0.5 gives convergence."],
    ["For what value of k does x² + kx + 9 = 0 have a repeated positive root?","−6","6","−3","3","A repeated root requires k² = 36. The root is −k/2, so k must be negative."],
  ]],
  biology: [[
    ["Which structure controls movement of substances into and out of a cell?","Cell membrane","Nucleus","Ribosome","Cell wall","The cell membrane is selectively permeable."],
    ["In which organelle does most aerobic respiration take place?","Mitochondrion","Chloroplast","Nucleus","Ribosome","The mitochondrion is the site of most aerobic ATP production."],
    ["What does an enzyme do in a reaction?","It lowers the activation energy","It increases the activation energy","It is used up as a reactant","It changes the equilibrium constant","Enzymes catalyse reactions by providing a route with a lower activation energy."],
  ],[
    ["A cell is 60 μm long. Its image is 30 mm long. What is the magnification?","×500","×2","×50","×5,000","Convert 30 mm to 30,000 μm, then divide by 60 μm."],
    ["In a cross between two heterozygotes, Aa × Aa, what proportion of offspring are expected to show the recessive phenotype?","1/4","1/2","3/4","0","Only the aa genotype shows the recessive phenotype."],
    ["A plant tissue sample gains 0.8 g from a starting mass of 4.0 g in dilute solution. What is its percentage mass change?","+20%","+16%","+5%","−20%","Divide the increase by the initial mass and multiply by 100. Water entered by osmosis."],
  ]],
  "advanced-biology": [[
    ["Which bond joins adjacent amino acids in a polypeptide?","Peptide bond","Glycosidic bond","Phosphodiester bond","Hydrogen bond","A peptide bond forms in a condensation reaction between amino acids."],
    ["Which enzyme synthesises an RNA strand using a DNA template?","RNA polymerase","DNA ligase","Amylase","DNA helicase","RNA polymerase synthesises RNA during transcription."],
    ["Which molecule is the immediate energy donor in many cellular reactions?","ATP","Starch","DNA","Cellulose","ATP hydrolysis can be coupled to energy-requiring processes."],
  ],[
    ["A competitive inhibitor is present. What happens to the maximum rate if substrate is increased enough?","It approaches the uninhibited maximum","It becomes zero","It always exceeds the uninhibited maximum","It is permanently capped below the uninhibited maximum","At sufficiently high substrate concentration, substrate outcompetes the inhibitor for active sites."],
    ["In an ideal Hardy–Weinberg population, 4% have a recessive phenotype. What fraction are expected to be heterozygous?","32%","4%","16%","64%","q² = 0.04, so q = 0.2 and p = 0.8. The heterozygote frequency is 2pq = 0.32."],
    ["If the field-of-view diameter halves, what fraction of the original circular area is visible?","One quarter","One half","One eighth","The same area","Area is proportional to the square of the diameter. (1/2)² = 1/4."],
  ]],
  chemistry: [[
    ["How many protons are in an atom with atomic number 12?","12","6","24","It depends on the isotope","Atomic number is the number of protons; isotopes differ in neutrons."],
    ["Which ion gives an aqueous alkaline solution its characteristic properties?","OH⁻","H⁺","Na⁺","Cl⁻","Alkaline solutions contain hydroxide ions."],
    ["Which type of bonding holds Na⁺ and Cl⁻ together in solid sodium chloride?","Ionic","Covalent","Metallic","Hydrogen bonding","Oppositely charged ions attract in the ionic lattice."],
  ],[
    ["How many moles are in 5.6 g of calcium oxide (Mᵣ = 56)?","0.10 mol","0.01 mol","1.0 mol","10 mol","Amount = mass divided by molar mass = 5.6 ÷ 56."],
    ["What mass of magnesium oxide forms when 2.4 g of magnesium reacts completely with oxygen? Use Aᵣ: Mg = 24, O = 16.","4.0 g","2.4 g","3.2 g","5.6 g","0.10 mol of Mg makes 0.10 mol of MgO, with a molar mass of 40 g/mol."],
    ["What is the concentration of a solution containing 0.050 mol in 250 cm³?","0.20 mol/dm³","0.0125 mol/dm³","0.050 mol/dm³","200 mol/dm³","250 cm³ is 0.250 dm³. Concentration = 0.050 ÷ 0.250."],
  ]],
  "advanced-chemistry": [[
    ["What is the oxidation number of sulfur in SO₄²⁻?","+6","+8","+4","−2","Four oxygen atoms contribute −8. Sulfur must be +6 to make the total −2."],
    ["What shape does a methane molecule have?","Tetrahedral","Trigonal planar","Square planar","Pyramidal","The four bonding pairs around carbon repel equally in a tetrahedral arrangement."],
    ["What is the pH of a strong monoprotic acid with [H⁺] = 0.001 mol/dm³?","3","−3","1","11","pH = −log₁₀[H⁺] = 3."],
  ],[
    ["Doubling [X] quadruples the initial rate; doubling [Y] has no effect. What is the rate equation?","Rate = k[X]²","Rate = k[X][Y]","Rate = k[X]²[Y]","Rate = k[Y]²","The reaction is second order with respect to X and zero order with respect to Y."],
    ["25.0 cm³ of 0.100 mol/dm³ H₂SO₄ reacts completely with 0.200 mol/dm³ NaOH. What volume of NaOH is needed?","25.0 cm³","12.5 cm³","50.0 cm³","10.0 cm³","0.00250 mol of acid needs 0.00500 mol of NaOH. Divide that amount by 0.200 mol/dm³."],
    ["A reversible reaction is exothermic in the forward direction. What happens to Kc when temperature increases?","It decreases","It increases","It stays the same","It becomes exactly one","Heating favours the endothermic reverse reaction, so the equilibrium constant for the forward reaction decreases."],
  ]],
  physics: [[
    ["What is the SI unit of power?","Watt","Joule","Newton","Coulomb","One watt is one joule transferred per second."],
    ["A 3 Ω resistor has 2 A flowing through it. What is the potential difference?","6 V","1.5 V","5 V","0.67 V","Use V = IR = 2 × 3."],
    ["What is conserved in an isolated collision?","Total momentum","Total kinetic energy in every collision","The speed of each object","The force on each object","Total momentum is conserved if there is no resultant external force."],
  ],[
    ["A 2 kg object speeds up from 3 m/s to 7 m/s. How much does its kinetic energy increase?","40 J","16 J","49 J","58 J","ΔE = ½ × 2 × (7² − 3²) = 40 J."],
    ["Two 6 Ω resistors are connected in parallel to a 12 V supply. What total current is drawn?","4 A","1 A","2 A","6 A","Their equivalent resistance is 3 Ω. The total current is 12 ÷ 3 = 4 A."],
    ["A wave travels at 340 m/s with a frequency of 425 Hz. What is its wavelength?","0.80 m","1.25 m","85 m","765 m","Wavelength = wave speed divided by frequency."],
  ]],
  "advanced-physics": [[
    ["What is the gradient of a momentum–time graph?","Resultant force","Impulse","Velocity","Kinetic energy","Resultant force equals rate of change of momentum."],
    ["Which equation gives the energy of one photon?","E = hf","E = Fd","E = ½mv²","E = VQ only","Planck’s constant multiplied by frequency gives photon energy."],
    ["What is the unit of electric field strength?","N C⁻¹","N C","C N⁻¹","J C","Electric field strength is force per unit positive charge."],
  ],[
    ["A capacitor discharges through a resistor. After one time constant, approximately what percentage of the initial charge remains?","37%","63%","50%","14%","For exponential decay Q/Q₀ = e⁻¹ ≈ 0.368 after one time constant."],
    ["An electron and a proton have the same non-relativistic momentum magnitude. How do their de Broglie wavelengths compare?","They are equal","The electron’s is longer","The proton’s is longer","Neither has a wavelength","The de Broglie wavelength depends on momentum alone: λ = h/p."],
    ["The amplitude of an ideal simple harmonic oscillator doubles, with mass and frequency fixed. What happens to its total energy?","It quadruples","It doubles","It halves","It stays the same","The total energy is proportional to amplitude squared."],
  ]],
  "computer-science": [[
    ["What is the decimal value of binary 10110?","22","20","18","26","Add the place values 16 + 4 + 2."],
    ["Which data structure follows first in, first out?","Queue","Stack","Tree","Set","A queue removes items in the order they were added."],
    ["What must be true of a list before binary search is applied?","It must be sorted","It must contain an odd number of items","It must be stored in a queue","Its entries must all be different","Binary search uses order to discard half the remaining search space."],
  ],[
    ["A greyscale image has 200 × 100 pixels and 256 possible levels. With no compression or header, what is its size?","20,000 bytes","160,000 bytes","2,500 bytes","5,120,000 bytes","256 levels require 8 bits (one byte) per pixel. There are 20,000 pixels."],
    ["What is the smallest number representable in 8-bit two’s complement?","−128","−127","−255","0","The sign bit has place value −128; all other bits are zero for the minimum."],
    ["How many times does the inner statement execute when an outer loop runs 6 times and its inner loop runs from 1 to i on outer iteration i?","21","36","12","18","The total is 1 + 2 + 3 + 4 + 5 + 6 = 21."],
  ]],
  "english-language": [[
    ["In ‘The wind whispered through the gate’, which technique gives wind a human action?","Personification","Simile","Rhyme","Alliteration","‘Whispered’ assigns a human action to the wind."],
    ["Which is a simile?","The road gleamed like glass.","The road was a ribbon.","The road curved into town.","The road seemed empty.","Here ‘like’ explicitly compares the road to glass."],
    ["Which word most directly signals contrast?","However","Moreover","Therefore","Similarly","‘However’ introduces a qualification or contrasting point."],
  ],[
    ["‘She opened the letter. Nothing.’ Which effect is best supported by the second sentence?","It delays explanation and emphasises the lack of a response.","It proves an omniscient narrator.","It explains why the letter was sent.","It establishes a rhyme scheme.","The isolated word creates a pause and draws attention to absence without explaining it."],
    ["‘The committee says it has listened. It has not.’ What is the strongest analysis?","The short rebuttal undercuts the committee’s claim.","The writer shifts to a different time period.","The writer praises the committee’s actions.","The writer uses a metaphor to describe hearing.","Repeating the auxiliary before negating it sharpens the disagreement."],
    ["Which opening best adapts a formal letter to a local council?","I am writing to request safer crossings outside the school.","Hey, you lot need to fix it.","There’s a thing happening and it’s bad.","Did I tell you about yesterday?","It directly states a specific request and fits a formal audience."],
  ]],
  "english-literature": [[
    ["What is dramatic irony?","The audience knows something a character does not.","A character speaks directly to another character.","A poem has an unexpected rhyme.","Two words begin with the same sound.","The difference between the audience’s and character’s knowledge creates the irony."],
    ["What is a recurring element such as a repeated image called?","Motif","Plot twist","Aside","Climax","A recurring image, phrase or idea can work as a motif."],
    ["Which term describes what the plot is about at the level of ideas?","Theme","Setting","Meter","Stage direction","Themes are broader ideas explored through the text."],
  ],[
    ["A play opens and closes with the same locked door. Which interpretation is best supported by that structural detail alone?","The repeated image invites comparison between the opening and ending.","The ending certainly establishes a new narrator.","The door must represent wealth.","The play must be written in prose.","A repeated opening/closing image is a structural echo; further evidence is needed for a specific symbolic meaning."],
    ["A narrator’s account repeatedly conflicts with other characters’ accounts. What is the most defensible conclusion?","Readers have reason to question the narrator’s reliability.","The narrator is always deliberately lying.","Other characters must be telling the truth.","The novel is written in the third person.","Conflicting perspectives create doubt but do not, by themselves, prove who is right."],
    ["A character jokes publicly, then privately admits fear. What does the contrast most directly reveal?","A gap between public performance and private feeling.","A change of historical period.","That the character has no sense of humour.","That the author shares the character’s opinions.","Comparing the public and private moments shows that outward behaviour need not reflect inner emotion."],
  ]],
  history: [[
    ["Which is a primary source for an event?","A diary written by someone who witnessed it","A modern textbook summary","A recent podcast explaining it","A later historical novel","A contemporary eyewitness diary is a primary source, though it still needs evaluation."],
    ["What does ‘consequence’ mean in a historical argument?","A result of an event or development","The date an event began","The person who recorded an event","A source’s intended audience","A consequence is an effect or outcome."],
    ["Which question checks a source’s provenance?","Who made it, when and for whom?","How many letters are in the title?","How long is the document?","What page is it printed on?","Provenance is about where the source came from and the circumstances of its creation."],
  ],[
    ["Two newspapers report the same protest differently. What is the best next step?","Compare their audience and purpose, then corroborate their factual claims.","Discard both because they disagree.","Assume the longer report is more reliable.","Use only the newspaper published first.","Disagreement can reveal perspectives; factual claims should be tested against independent evidence."],
    ["A government poster celebrates increased production. What can it most directly show?","What the government wanted the public to believe.","That production definitely rose as claimed.","That everyone believed the claim.","That workers’ wages increased.","The poster is direct evidence of the message, not proof of either the statistics or public reaction."],
    ["A tax increase preceded a revolt. Which additional evidence most strengthens a causal argument?","Independent accounts showing protesters cited the tax as a grievance.","A map of the area with no economic details.","A list of rulers long before the tax.","A record that the revolt happened after the tax.","Sequence alone does not establish causation. Evidence linking the grievance to participants strengthens the explanation."],
  ]],
  geography: [[
    ["Which process describes the wearing away of rock in place?","Weathering","Transportation","Deposition","Evaporation","Weathering breaks down rock in place; erosion involves removal."],
    ["What does a map scale express?","The relationship between map and real-world distance","The highest elevation shown","The direction of contour lines","The yearly rainfall","A map scale converts measured map distances into real-world distances."],
    ["Which is an example of renewable energy?","Wind power","Coal","Oil","Natural gas","Wind is replenished by natural atmospheric processes."],
  ],[
    ["On a 1:25,000 map, two points are 6 cm apart. What is the straight-line distance?","1.5 km","0.15 km","6 km","15 km","6 × 25,000 cm = 150,000 cm = 1.5 km."],
    ["If two identical storms fall on the same basin, why might peak river flow be higher after a wet week?","Wet soil can take up less extra water, so more flows over the surface.","More precipitation evaporates before reaching the basin.","The drainage basin becomes smaller.","River discharge no longer depends on runoff.","Saturated soil reduces infiltration capacity, speeding surface runoff."],
    ["A town’s population rises from 80,000 to 92,000. What is the percentage increase?","15%","12%","13%","20%","Divide the increase (12,000) by the starting population (80,000)."],
  ]],
  economics: [[
    ["What is opportunity cost?","The value of the next best alternative forgone","The sum of every alternative’s value","A cost that never changes","Only the amount of money spent","Choices involve giving up the next best alternative."],
    ["What is inflation?","A sustained rise in the general price level","A rise in only one price","A fall in the unemployment rate","An increase in the quantity of one good","Inflation concerns the general price level, not one item."],
    ["An improvement in productivity usually shifts which curve, all else equal?","Supply to the right","Demand to the left","Supply to the left","Demand to the right","More output can be supplied for a given price after productivity improves."],
  ],[
    ["Price rises by 10% and quantity demanded falls by 20%. What is the price elasticity of demand using these percentage changes?","−2","−0.5","2","0.5","Divide −20% by +10%. The magnitude is 2, so demand is elastic."],
    ["With inelastic demand and elastic supply, who usually bears more of a per-unit tax?","Consumers","Producers","The government","Neither side","The less elastic side is less able to change its behaviour and usually bears more of the tax."],
    ["Under a binding maximum price in a standard competitive market, what is the immediate effect?","Quantity demanded exceeds quantity supplied.","Quantity supplied exceeds quantity demanded.","Demand shifts to the left.","The market clears at a higher price.","A price ceiling below equilibrium creates excess demand at the legal price."],
  ]],
  business: [[
    ["What is revenue?","Sales income before costs are deducted","Sales income after all costs","Only the money borrowed","The value of unsold stock","Revenue is the income from sales before costs."],
    ["Which of these is a fixed cost in the short run?","Monthly rent for the shop","Packaging per order","Ingredients per cake","Commission per sale","Rent generally stays the same over the period regardless of the number of units sold."],
    ["What is a cash inflow?","Money received by the business","Money paid to suppliers","A planned but unpaid expense","The difference between revenue and costs","An inflow is cash entering the business."],
  ],[
    ["Fixed costs are £1,200. The price is £8 and variable cost £5 per unit. What is the break-even output?","400 units","150 units","240 units","600 units","Contribution per unit is £3, so break-even output is 1,200 ÷ 3."],
    ["Revenue is £50,000 and gross profit is £15,000. What is the gross profit margin?","30%","70%","15%","33⅓%","Divide gross profit by revenue and multiply by 100."],
    ["A firm has £600 in cash, receives £900 and pays out £1,200. What is its closing cash balance?","£300","£1,500","−£300","£2,100","Add the inflows to the opening balance, then deduct the outflows."],
  ]],
  psychology: [[
    ["Which variable is measured as the outcome in an experiment?","Dependent variable","Independent variable","Extraneous variable","Control group","The dependent variable is measured; the independent variable is manipulated."],
    ["Which correlation indicates the strongest linear relationship?","−0.90","+0.50","0.00","−0.40","Strength depends on the magnitude, not the sign."],
    ["Which term means participants agree after being told what the study involves?","Informed consent","Random allocation","Counterbalancing","Debriefing","Informed consent lets participants make an informed choice before taking part."],
  ],[
    ["Every participant completes condition A then B. What design adjustment best addresses order effects?","Counterbalance the order across participants.","Increase the length of condition A.","Use more questions in condition B.","Exclude participants with average scores.","Having some participants do B first helps distribute practice and fatigue effects."],
    ["A study finds that screen time and poor sleep are correlated. What is the sound conclusion?","An association was observed, but causation has not been established.","Screen time definitely causes poor sleep.","Poor sleep definitely causes screen use.","The two variables must be unrelated.","Reverse direction or a third variable could explain the association."],
    ["Scores are 2, 3, 3, 4 and 28. Which measure best represents the typical score if outliers should have little effect?","Median","Mean","Range","Sum","The median is the middle score, 3, and is much less affected by the outlier than the mean."],
  ]],
  french: [[
    ["What does « demain » mean?","Tomorrow","Yesterday","Now","Always","« Demain » means tomorrow."],
    ["Choose the correct phrase for ‘my sister’.","ma sœur","mon sœur","mes sœur","moi sœur","« Sœur » is feminine singular, so use « ma »."],
    ["In « Il fait froid », what is being described?","The weather is cold.","He feels ill.","It is late.","The room is small.","« Il fait froid » is a common expression for cold weather."],
  ],[
    ["Complete: « Hier, elles ___ au cinéma. »","sont allées","ont allées","sont allé","vont aller","« Aller » takes « être » in the perfect tense and the participle agrees with « elles »."],
    ["Which sentence means ‘If I had time, I would travel’?","Si j’avais le temps, je voyagerais.","Si j’ai le temps, je voyageais.","Si j’avais le temps, j’ai voyagé.","Si j’aurai le temps, je voyage.","This hypothetical uses the imperfect after « si » and the conditional in the main clause."],
    ["Replace « les films » in « Je regarde les films. »","Je les regarde.","Je leur regarde.","Je lui regarde.","Je regarde les.","The direct object pronoun « les » is placed before the conjugated verb."],
  ]],
  german: [[
    ["What does « gestern » mean?","Yesterday","Today","Tomorrow","Soon","« Gestern » means yesterday."],
    ["Which means ‘with my friend’ (a male friend)?","mit meinem Freund","mit meinen Freund","mit mein Freund","mit meine Freund","« Mit » takes the dative; masculine « mein » becomes « meinem »."],
    ["What does « Ich bleibe zu Hause » mean?","I’m staying at home.","I’m leaving the house.","I’m visiting a friend.","I’m going to school.","« Bleiben » means to stay; « zu Hause » means at home."],
  ],[
    ["Choose the correct word order after « weil »: ‘because I have to study tomorrow’.","weil ich morgen lernen muss","weil ich muss morgen lernen","weil muss ich morgen lernen","weil morgen ich muss lernen","« Weil » introduces a subordinate clause, so the finite verb « muss » goes last."],
    ["Which sentence means ‘Yesterday I went into town’?","Gestern bin ich in die Stadt gefahren.","Gestern habe ich in der Stadt gefahren.","Gestern ich bin in die Stadt gefahren.","Gestern bin ich in der Stadt gefahren.","With a destination, use « in die Stadt ». « Fahren » takes « sein » here and the finite verb is second."],
    ["Choose the standard written German sentence for ‘Although it was raining, we went for a walk’.","Obwohl es regnete, gingen wir spazieren.","Obwohl es regnete, wir gingen spazieren.","Obwohl regnete es, gingen wir spazieren.","Obwohl es regnete, gehen wir spazieren.","The main-clause finite verb comes immediately after the initial subordinate clause."],
  ]],
  spanish: [[
    ["What does « ayer » mean?","Yesterday","Tomorrow","Today","Never","« Ayer » means yesterday."],
    ["Choose the correct phrase for ‘the red houses’.","las casas rojas","los casas rojos","las casa roja","los casa roja","Both the article and adjective agree with the feminine plural noun."],
    ["What does « tengo dieciséis años » mean?","I am sixteen years old.","I have sixty years.","I have sixteen brothers.","I will be sixteen next year.","Spanish uses « tener » plus a number of years to express age."],
  ],[
    ["Complete: « Cuando era pequeño, ___ al parque todos los sábados. »","iba","fui","iré","he ido","The imperfect fits a repeated habit in the past."],
    ["Which sentence means ‘If I could, I would live near the sea’?","Si pudiera, viviría cerca del mar.","Si puedo, vivía cerca del mar.","Si podré, vivo cerca del mar.","Si pudiera, viví cerca del mar.","The imperfect subjunctive goes after « si » and the conditional goes in the main clause."],
    ["Which is the natural replacement for « los libros » in « Compré los libros »?","Los compré.","Les compré.","Lo compré.","Compré los.","The masculine plural direct object pronoun « los » goes before the conjugated verb."],
  ]],
  philosophy: [[
    ["In the traditional JTB account, what does the J stand for?","Justified","Judged","Joint","Just","The traditional account defines knowledge as justified true belief."],
    ["When an argument is deductively valid, what follows?","If the premises are all true, the conclusion must be true.","Its premises are all true.","Its conclusion is in fact true.","It has exactly two premises.","Validity is about the relationship between premises and conclusion, not the actual truth of the premises."],
    ["Which term means an argument is valid and has true premises?","Sound","Inductive","Circular","Analytic","Soundness requires both validity and true premises."],
  ],[
    ["Someone checks a stopped clock at the one moment it shows the right time. Why might this challenge justified true belief as sufficient for knowledge?","Their true belief may be correct through luck despite their evidence.","The statement about the time is false.","They do not believe what the clock says.","The clock can never display a real time.","The belief can have apparent justification and be true, yet its truth is coincidental."],
    ["If P then Q; not Q; therefore not P. What form is this?","Modus tollens","Affirming the consequent","Denying the antecedent","Modus ponens","Modus tollens validly denies the antecedent after denying the consequent."],
    ["A rule is claimed to hold in every possible case. What is sufficient to refute that claim?","One genuine counterexample within its stated scope.","One example where the rule works.","Evidence that many people doubt it.","A different claim about a separate topic.","A universal claim fails when even one in-scope case contradicts it."],
  ]],
  statistics: [[
    ["What is the median of 2, 3, 5, 8 and 12?","5","3","6","8","The five values are in order, so the median is the third value."],
    ["What does a scatter diagram display?","Paired values of two quantitative variables","A count in each of several named categories","Only the median of one set","A frequency table with no axes","Each point represents both values for one observation."],
    ["Which number describes the middle 50% spread of a distribution?","Interquartile range","Range","Mean","Mode","The interquartile range is upper quartile minus lower quartile."],
  ],[
    ["A set of scores has mean 14. Each score is multiplied by 3 and then increased by 2. What is the new mean?","44","42","48","16","The mean transforms in the same way: 3 × 14 + 2 = 44."],
    ["A fair coin is tossed three times. What is the probability of exactly two heads?","3/8","1/8","1/2","3/4","There are three arrangements with two heads out of eight equally likely outcomes."],
    ["A café averages 12 customers per hour over four hours and 20 per hour over the next two hours. What is the mean per hour over all six hours?","14⅔","16","15","18","Weight the hourly averages by the periods: (4×12 + 2×20)/6 = 88/6."],
  ]],
};
const advanced=new Set(["as-level","a-level","ib","ap"]);
export function originalBank(level:string,subject:string):Bank|undefined {
  const alias:Record<string,string>={"mathematics-a":"mathematics","mathematics-b":"mathematics","further-mathematics":"mathematics","additional-mathematics":"mathematics","additional-maths":"mathematics","further-maths":"mathematics","mathematics-analysis-and-approaches":"mathematics","mathematics-applications-and-interpretation":"mathematics","business-studies":"business"};
  const ap:Record<string,string>={"ap-biology":"biology","ap-chemistry":"chemistry","ap-psychology":"psychology","ap-microeconomics":"economics","ap-computer-science-principles":"computer-science","ap-statistics":"statistics","ap-english-language-and-composition":"english-language","ap-english-literature-and-composition":"english-literature","ap-united-states-history":"history","ap-european-history":"history","ap-world-history-modern":"history"};
  if(level==="ap"&&!Object.hasOwn(ap,subject))return;
  const key=(level==="ap"?ap[subject]:alias[subject])??subject;
  if(advanced.has(level)&&Object.hasOwn(bank,"advanced-"+(key==="mathematics"?"maths":key)))return bank["advanced-"+(key==="mathematics"?"maths":key)];
  if(advanced.has(level)&&level!=="ap"&&!["computer-science","economics","business","psychology","philosophy","statistics"].includes(key))return;
  return Object.hasOwn(bank,key)?bank[key]:undefined;
}
