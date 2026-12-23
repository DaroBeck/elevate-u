/** Independently authored short practice items. The correct answer is recorded
 * alongside three distinct distractors and an explicit mathematical/scientific
 * justification. These are ElevateU practice questions, not exam-board copies. */
export type MethodSeed=readonly [prompt:string,correct:string,distractors:readonly string[],explanation:string];
export type QuestionSeed=readonly [prompt:string,correct:string,distractors:readonly string[],explanation:string,method?:MethodSeed];
export type TrailPack={id:string;topic:string;questions:readonly QuestionSeed[]};
const pack=(id:string,topic:string,...questions:QuestionSeed[]):TrailPack=>({id,topic,questions});
export const foundationMaths:TrailPack[]=[
  pack("linear-equations","Equations and inequalities",
    ["Solve 3x + 4 = 19.","x = 5",["x = 7","x = 15","x = 23/3"],"Subtract 4, then divide by 3: 3x = 15, x = 5.",["Which first step preserves equality?","Subtract 4 from both sides",["Add 4 to one side","Divide only 19 by 3","Subtract 3 from both sides"],"Apply the inverse of addition to both sides."]],
    ["Solve 5(x − 2) = 2x + 8.","x = 6",["x = 2","x = 18","x = 4"],"Expand: 5x − 10 = 2x + 8. Hence 3x = 18, x = 6.",["Which expanded equation is equivalent?","5x − 10 = 2x + 8",["5x − 2 = 2x + 8","5x + 10 = 2x + 8","5x − 10 = 10x + 8"],"Multiply both terms inside the bracket by five."]],
    ["Solve 2(3x − 4) − (x + 5) = 17.","x = 6",["x = 4","x = 8","x = 30"],"6x − 8 − x − 5 = 17, so 5x = 30 and x = 6.",["Which is the correct simplified left-hand side?","5x − 13",["5x − 3","7x − 13","5x + 13"],"Distribute the minus to both x and 5, and combine like terms."]]),
  pack("percentages","Number and percentages",
    ["Increase £80 by 15%.","£92",["£68","£95","£12"],"80 × 1.15 = 92.",["Which multiplier is appropriate?","1.15",["0.15","0.85","1.85"],"The original 100% plus 15% is 115%."]],
    ["A coat costs £72 after a 20% reduction. What was its original price?","£90",["£86.40","£57.60","£92"],"72 represents 80% of the original price; 72 ÷ 0.8 = 90.",["Which equation models the original price p?","0.8p = 72",["1.2p = 72","p − 20 = 72","0.2p = 72"],"A reduction of 20% leaves 80% of the starting price."]],
    ["A balance starts at £500, increases 10%, then decreases 20%. What is the final balance?","£440",["£450","£400","£460"],"Successive multipliers give 500 × 1.10 × 0.80 = £440.",["Which expression models both changes?","500 × 1.10 × 0.80",["500 × 0.90","500 × 0.10 × 0.20","500 + 10 − 20"],"Apply each percentage to the balance at that stage, not the original balance."]]),
  pack("probability","Probability",
    ["A fair six-sided die is rolled. What is P(rolling more than 4)?","1/3",["1/6","1/2","2/3"],"Two outcomes, 5 and 6, out of six equally likely outcomes.",["Which outcomes count as success?","5 and 6",["4, 5 and 6","Only 6","1, 2, 3 and 4"],"More than 4 excludes 4."]],
    ["A bag contains 3 red and 2 blue counters. Two are drawn without replacement. What is P(two red)?","3/10",["9/25","2/5","3/5"],"3/5 × 2/4 = 6/20 = 3/10.",["Which expression uses the changed sample space?","(3/5) × (2/4)",["(3/5)²","(3/5) + (2/4)","(3/5) × (3/4)"],"After a red counter is removed, two reds remain among four counters."]],
    ["A bag has 4 green and 3 yellow counters. Two are drawn without replacement. What is P(one of each colour)?","4/7",["2/7","12/49","3/7"],"There are two orders: (4/7)(3/6) + (3/7)(4/6) = 24/42 = 4/7.",["Which plan covers every valid outcome?","Add green-then-yellow and yellow-then-green",["Count green-then-yellow only","Multiply the two single-draw probabilities without adjusting the total","Add the probabilities of drawing green and yellow on the first draw"],"The two different orders are mutually exclusive and both satisfy the event."]]),
  pack("trigonometry","Geometry and trigonometry",
    ["A right triangle has opposite side 6 cm and hypotenuse 10 cm. What is sin θ?","0.6",["0.8","1.67","0.4"],"Sine is opposite divided by hypotenuse, 6/10.",["Which ratio uses these two sides?","sin θ = opposite / hypotenuse",["cos θ = opposite / hypotenuse","tan θ = hypotenuse / opposite","sin θ = adjacent / opposite"],"Use SOH-CAH-TOA."]],
    ["A ladder of length 8 m makes a 30° angle with horizontal ground. How high above ground does it reach?","4 m",["6.93 m","16 m","2 m"],"The vertical height is opposite the angle: 8 sin 30° = 4.",["Which equation gives the height h?","h = 8 sin 30°",["h = 8 cos 30°","h = 8 / sin 30°","h = 8 tan 30°"],"The ladder is the hypotenuse; the height is the opposite side."]],
    ["A rectangular cuboid is 6 m long, 8 m wide and 12 m high. Find its space diagonal to 2 decimal places.","15.62 m",["10.00 m","14.42 m","26.00 m"],"Base diagonal = √(6²+8²)=10. Space diagonal = √(10²+12²)=√244≈15.62.",["What is the diagonal of its base?","10 m",["14 m","√28 m","48 m"],"Apply Pythagoras to the base first, then use the vertical height."]]),
];
export const advancedMaths:TrailPack[]=[
  pack("differentiation","Differentiation",
    ["Differentiate y = 4x³ + 2x − 7.","12x² + 2",["4x² + 2","12x³ + 2","12x² − 7"],"Power rule: derivative of 4x³ is 12x²; of 2x is 2; constant vanishes.",["Which derivative rule applies to xⁿ?","nxⁿ⁻¹",["nxⁿ","xⁿ⁺¹/(n+1)","(n−1)xⁿ"],"Multiply by the original power and reduce the power by one."]],
    ["Find the gradient of y = x³ − 5x at x = 2.","7",["−3","12","3"],"dy/dx = 3x² − 5; substitute 2 to get 12 − 5 = 7.",["Which gradient function is correct?","3x² − 5",["x² − 5","3x² − 5x","3x − 5"],"Differentiate before substituting a value of x."]],
    ["For y = x³ − 6x² + 9x + 1, classify the stationary point at x = 1.","Local maximum",["Local minimum","Non-stationary point","Stationary inflection"],"y′ = 3x² − 12x + 9 = 0 at x=1. y″ = 6x−12 = −6, so a local maximum.",["Which second-derivative value applies at x = 1?","−6",["6","0","−12"],"A negative second derivative at a stationary point indicates a local maximum."]]),
  pack("integration","Integration",
    ["Find ∫ 6x² dx.","2x³ + C",["12x + C","6x³ + C","3x³ + C"],"Raise the power from two to three and divide 6 by 3; add the constant.",["Which rule integrates xⁿ when n ≠ −1?","xⁿ⁺¹/(n+1) + C",["nxⁿ⁻¹","xⁿ⁻¹/(n−1)","nxⁿ⁺¹ + C"],"Integration reverses the power rule."]],
    ["Evaluate ∫₀² (3x² + 1) dx.","10",["8","14","6"],"Antiderivative x³+x; at 2 gives 8+2, at 0 gives 0.",["Which antiderivative fits the integrand?","x³ + x",["6x + 1","3x³ + x","x³ + 1"],"Integrate each term separately, then evaluate upper minus lower limit."]],
    ["Find the area between y=4−x² and the x-axis from x=0 to x=2.","16/3",["8/3","8","4/3"],"Curve is above axis; ∫₀²(4−x²) dx = [4x − x³/3]₀² = 8−8/3 = 16/3.",["Which integral gives the area?","[4x − x³/3]₀²",["[4x − x³]₀²","[−2x]₀²","[4 − x³/3]₀²"],"Integrate the non-negative ordinate over the stated interval."]]),
  pack("exponentials","Exponentials and logarithms",
    ["Solve 2ˣ = 16.","x = 4",["x = 8","x = 2","x = 32"],"16 = 2⁴.",["Which equality is true?","16 = 2⁴",["16 = 2³","16 = 2⁸","16 = 4³"],"Write both sides using the same positive base."]],
    ["Solve e^(2x) = 7.","x = (ln 7)/2",["x = ln(7/2)","x = 2 ln 7","x = 7/2"],"Taking natural logarithms yields 2x = ln 7.",["Which operation is valid?","Take natural logarithms of both positive sides",["Divide the exponent by 7","Subtract 2 from 7","Replace e by 1"],"ln and eˣ are inverse functions."]],
    ["Given N = 200e^(0.05t), find the time to double N.","t = 20 ln 2",["t = ln 2/20","t = 40","t = ln 400"],"Set N=400, divide by 200: e^(0.05t)=2. Then 0.05t=ln2, so t=20ln2.",["After dividing by the initial amount, which equation results?","e^(0.05t) = 2",["e^(0.05t) = 400","0.05t = 2","e^t = 0.1"],"Doubling means the ratio of final to initial amount equals two."]]),
];
export const foundationBiology:TrailPack[]=[
  pack("cells","Cell biology",
    ["Which structure controls entry and exit of substances from a typical animal cell?","Cell membrane",["Cell wall","Ribosome","Nucleus"],"The selectively permeable cell membrane controls movement into and out of the cell."],
    ["Which adaptation makes a root hair cell effective at absorbing mineral ions?","A long projection increases its surface area",["No cell membrane","A thick waterproof wax layer","A lack of mitochondria"],"The projection increases the area available for absorption; mitochondria supply ATP for active transport."],
    ["A cell image is 24 mm long and magnification is ×800. What is its actual length?","30 μm",["0.03 μm","300 μm","19 200 μm"],"Actual length = image/magnification = 24/800 mm = 0.03 mm = 30 μm.",["Which conversion is essential after calculating 0.03 mm?","Multiply by 1000 to obtain μm",["Divide by 1000","Multiply by 800 again","Leave the number unchanged"],"1 mm = 1000 micrometres."]]),
  pack("transport","Osmosis and transport",
    ["Which substance moves by osmosis?","Water",["Glucose","Sodium ions","Protein"],"Osmosis is the net movement of water across a partially permeable membrane."],
    ["What happens to a plant cell placed in a dilute solution compared with its cell sap?","It becomes turgid",["It becomes plasmolysed","All its proteins denature","Its cell wall dissolves"],"Water enters the cell by osmosis until turgor pressure limits further net uptake."],
    ["A potato cylinder changes mass from 5.0 g to 4.4 g. What is the percentage mass change?","−12%",["−0.6%","12%","−13.6%"],"Percentage change = (4.4−5.0)/5.0 × 100 = −12%; net water moved out.",["Which denominator is appropriate?","The initial mass, 5.0 g",["The final mass, 4.4 g","The mass change, 0.6 g","The sum of masses, 9.4 g"],"Percentage change is relative to the initial measurement."]]),
  pack("enzymes","Enzymes and digestion",
    ["Which term describes the part of an enzyme where a substrate binds?","Active site",["Cell wall","Ribosome","Nucleotide"],"The active site is complementary to the substrate, allowing enzyme-substrate complexes to form."],
    ["Why does increasing temperature initially speed an enzyme reaction?","Particles have more kinetic energy, causing more successful collisions",["The enzyme becomes a carbohydrate","The active site disappears","The substrate concentration always doubles"],"Greater kinetic energy increases successful enzyme-substrate collision frequency up to the optimum."],
    ["A rate is high at 37°C but nearly zero at 75°C. What explains the decline?","Denaturation changes the active site's shape so substrate binds poorly",["The enzyme is used up as a reactant","The substrate has lower kinetic energy at 75°C","Enzymes turn into water at 75°C"],"High temperature disrupts bonds maintaining tertiary structure, changing the active site and reducing catalysis."]),
  pack("photosynthesis","Photosynthesis",
    ["Which gas is a reactant in photosynthesis?","Carbon dioxide",["Oxygen","Nitrogen","Hydrogen"],"Carbon dioxide and water are used to produce glucose and oxygen using light energy."],
    ["At high light intensity, additional light stops increasing photosynthesis rate. What does this suggest?","Another factor is limiting the rate",["Photosynthesis does not use light","All chlorophyll becomes oxygen","The plant stops respiring"],"At a plateau another factor such as temperature or carbon dioxide becomes limiting."],
    ["A plant produces 20 bubbles/min at 20 cm from a lamp and 5 bubbles/min at 40 cm. Which conclusion is consistent with the results?","Doubling distance reduced the measured rate to one quarter",["Doubling distance doubled the measured rate","Temperature was definitely unchanged","The bubbles identify glucose production exactly"],"5/20=1/4. This is consistent with reduced light intensity; bubble count is only an approximate oxygen-production measure."]),
];
export const advancedBiology:TrailPack[]=[
  pack("enzymes","Enzymes",
    ["What happens to initial reaction rate as substrate concentration increases, with enzyme concentration fixed?","It rises and approaches a maximum",["It falls to zero","It always increases linearly","It is entirely unaffected"],"At high substrate concentration most active sites are occupied; rate approaches Vmax."],
    ["How can a reversible competitive inhibitor generally be overcome?","Increase substrate concentration",["Remove all substrate","Increase inhibitor concentration","Heat the enzyme until it denatures"],"Substrate and competitive inhibitor compete for the same binding site. More substrate increases the probability of substrate binding."],
    ["An inhibitor increases the apparent Km but leaves Vmax unchanged. Which mechanism fits?","Reversible competitive inhibition",["Pure non-competitive inhibition","Complete irreversible denaturation","An increase in enzyme concentration"],"Competition reduces apparent affinity (higher Km); sufficiently high substrate concentration can still achieve the original Vmax."]),
  pack("membranes","Biological membranes and transport",
    ["Which molecules form the basic bilayer of a cell membrane?","Phospholipids",["Cellulose","DNA","Starch"],"Amphipathic phospholipids form a bilayer with hydrophilic heads facing aqueous environments."],
    ["Why does facilitated diffusion of glucose not directly use ATP?","Glucose moves down its concentration gradient through a transport protein",["Glucose moves against its gradient through a pump","Glucose is broken down to ATP in the channel","Glucose always diffuses through the lipid core"],"Transport proteins allow movement down the electrochemical gradient without direct ATP hydrolysis."],
    ["Why can sodium-dependent glucose uptake in the small intestine continue when luminal glucose concentration is lower than cytoplasmic glucose concentration?","The down-gradient sodium influx supplies energy for glucose cotransport",["Glucose itself freely crosses against its gradient","The membrane destroys sodium ions","The sodium gradient is generated by glucose diffusion"],"A sodium-potassium ATPase maintains the sodium gradient; cotransport couples downhill sodium movement to uphill glucose transport."]),
  pack("genetics","Nucleic acids and protein synthesis",
    ["Which bond links adjacent nucleotides in one DNA strand?","Phosphodiester bond",["Peptide bond","Glycosidic bond between bases","Disulfide bond"],"Phosphodiester bonds link the sugar-phosphate backbone."],
    ["During translation, what is the role of a tRNA anticodon?","It pairs with a complementary mRNA codon",["It cuts introns from DNA","It catalyses DNA replication","It contains every amino acid in a polypeptide"],"Anticodon-codon pairing brings the corresponding amino acid to the ribosome."],
    ["Why might substitution of one base in a protein-coding gene leave its amino acid sequence unchanged?","Different codons can encode the same amino acid",["Every codon encodes every amino acid","All substitutions are in introns","DNA is never transcribed"],"The genetic code is degenerate: synonymous codons can specify the same amino acid."]),
];
export const foundationChemistry:TrailPack[]=[
  pack("moles","Quantitative chemistry",
    ["How many moles are in 18 g of water (Mr = 18)?","1 mol",["18 mol","0.0556 mol","324 mol"],"Amount = mass / molar mass = 18/18 = 1 mol.",["Which relationship applies?","n = m/M",["n = m×M","n = M − m","n = m+M"],"Divide mass in grams by molar mass in g/mol."]],
    ["Calculate the mass of 0.25 mol of carbon dioxide (Mr = 44).","11 g",["176 g","44 g","0.0057 g"],"m = nM = 0.25×44 = 11 g.",["Rearrange n = m/M to find mass.","m = nM",["m = n/M","m = M/n","m = n+M"],"Multiply both sides by molar mass."]],
    ["2H₂ + O₂ → 2H₂O. If 3 mol H₂ reacts completely with excess O₂, how many moles of water form?","3 mol",["1.5 mol","6 mol","2 mol"],"The balanced equation has a 2:2 H₂:H₂O mole ratio, hence 3 mol water.",["Which mole ratio is needed?","H₂ : H₂O = 1 : 1",["H₂ : H₂O = 2 : 1","H₂ : H₂O = 1 : 2","H₂ : H₂O = 3 : 2"],"Read the coefficients of the reactant and product from the balanced equation."]]),
  pack("bonding","Bonding and structure",
    ["What holds oppositely charged ions together in an ionic lattice?","Electrostatic attraction",["Shared electron pairs only","Gravity","Weak intermolecular forces only"],"Ionic bonding is strong electrostatic attraction between oppositely charged ions."],
    ["Why can molten sodium chloride conduct electricity?","Its ions are mobile",["Electrons are released from every nucleus","Its ions become stationary","It contains only neutral molecules"],"Mobile charged ions carry current in the molten ionic compound."],
    ["Why can graphite conduct electricity along its layers?","Each carbon contributes a delocalised electron that can move within layers",["Its carbon ions become mobile at room temperature","Each carbon atom has four separate ionic bonds","The weak forces between layers form electrical wires"],"Each carbon has three covalent bonds, leaving one electron delocalised over a layer."]),
  pack("rates","Rates of reaction",
    ["How does smaller particle size often affect reaction rate?","Increases the rate",["Always decreases it","Has no effect on any reaction","Stops collisions"],"Smaller particles expose more surface area for collisions."],
    ["What does a catalyst do?","Provides an alternative pathway with lower activation energy",["Increases enthalpy change","Is permanently consumed","Increases the equilibrium yield in both directions"],"A lower activation energy means more collisions have enough energy to react."],
    ["A reaction produces 30 cm³ gas in 15 s. Calculate the mean rate over those 15 s.","2 cm³/s",["0.5 cm³/s","45 cm³/s","450 cm³/s"],"30/15 = 2 cm³ per second. This is an average, not necessarily the instantaneous rate."]),
];
export const advancedChemistry:TrailPack[]=[
  pack("amount","Amount of substance",
    ["Calculate moles of solute in 250 cm³ of a 0.20 mol dm⁻³ solution.","0.050 mol",["50 mol","0.80 mol","0.0008 mol"],"250 cm³ = 0.250 dm³; n = cV = 0.20×0.250 = 0.050.",["Convert 250 cm³ to dm³.","0.250 dm³",["250 dm³","2.50 dm³","0.0250 dm³"],"Divide cubic centimetres by 1000."]],
    ["20.0 cm³ of 0.100 mol dm⁻³ HCl neutralises 10.0 cm³ NaOH. Find [NaOH].","0.200 mol dm⁻³",["0.0500 mol dm⁻³","0.100 mol dm⁻³","2.00 mol dm⁻³"],"HCl moles=0.00200; 1:1 neutralisation gives same NaOH moles in 0.0100 dm³, c=0.200.",["Which mole ratio does HCl + NaOH → NaCl + H₂O give?","1:1",["1:2","2:1","1:4"],"One mole of acid reacts with one mole of base."]],
    ["A sample contains 0.100 mol Mg. Mg + 2HCl → MgCl₂ + H₂. What minimum volume of 0.500 mol dm⁻³ HCl will react completely?","0.400 dm³",["0.200 dm³","0.0500 dm³","2.50 dm³"],"0.100 mol Mg needs 0.200 mol HCl; V=n/c=0.200/0.500=0.400 dm³.",["What amount of HCl is required?","0.200 mol",["0.100 mol","0.0500 mol","0.500 mol"],"Two moles HCl react per mole Mg."]]),
  pack("equilibrium","Chemical equilibria",
    ["What is true at dynamic equilibrium in a closed system?","Forward and reverse reaction rates are equal",["Reactant and product concentrations must be equal","The forward reaction stops","No molecules collide"],"Reactions continue in both directions with no net concentration change."],
    ["For N₂ + 3H₂ ⇌ 2NH₃, how does increasing pressure at fixed temperature affect equilibrium?","Favours formation of NH₃",["Favours only N₂","Does not affect position because both sides have molecules","Stops the reverse reaction"],"Increased pressure favours the side with fewer gas molecules (2 instead of 4)."],
    ["For A ⇌ 2B, at equilibrium [A]=0.20 and [B]=0.40 mol dm⁻³. Calculate Kc.","0.80 mol dm⁻³",["2.0 mol dm⁻³","0.40 mol dm⁻³","0.32 mol dm⁻³"],"Kc=[B]²/[A]=0.40²/0.20=0.80 mol dm⁻³.",["Which expression follows the stoichiometric coefficients?","[B]²/[A]",["[B]/[A]","[A]/[B]²","2[B]/[A]"],"Use powers equal to balanced-equation coefficients."]]),
  pack("energetics","Energetics",
    ["What sign is ΔH for an exothermic reaction?","Negative",["Positive","Always zero","Cannot have a sign"],"Heat leaves the system at constant pressure, so its enthalpy decreases."],
    ["A 100 g sample of water warms by 5.0°C (c=4.18 J g⁻¹ K⁻¹). How much heat does it gain?","2090 J",["20.9 J","83.6 J","418 J"],"q=mcΔT=100×4.18×5.0=2090 J.",["Which relationship applies?","q = mcΔT",["q = m/(cΔT)","q = m+c+ΔT","q = c/(mΔT)"],"Use mass times specific heat capacity times temperature increase."]],
    ["A reaction warms 50.0 g water by 8.0°C; c=4.18 J g⁻¹ K⁻¹; 0.020 mol reacts. Assuming no heat loss, estimate ΔH per mole.","−83.6 kJ mol⁻¹",["+83.6 kJ mol⁻¹","−1.67 kJ mol⁻¹","−836 kJ mol⁻¹"],"Water gains 50×4.18×8=1672 J. Reaction loses this: −1.672 kJ/0.020 mol=−83.6 kJ/mol.",["Which sign and conversion must be used?","Reaction loses 1.672 kJ",["Reaction gains 1.672 kJ","Reaction loses 1672 kJ","Reaction gains 1672 kJ"],"Heat gained by surroundings is heat lost by the reacting system; divide joules by 1000."]]),
];
export const foundationPhysics:TrailPack[]=[
  pack("electricity","Electricity",
    ["What is the SI unit of electrical resistance?","Ohm (Ω)",["Volt (V)","Ampere (A)","Watt (W)"],"Resistance is measured in ohms."],
    ["A 6 Ω resistor carries 2 A. Find the potential difference.","12 V",["3 V","0.33 V","8 V"],"V=IR=2×6=12 V."],
    ["Two 6 Ω resistors are in parallel across 12 V. What is the total current?","4 A",["2 A","1 A","0.5 A"],"Each branch carries 2 A, so total current is 4 A; equivalent resistance is 3 Ω.",["What is the combined resistance?","3 Ω",["12 Ω","6 Ω","36 Ω"],"Equal resistances in parallel have half the individual resistance."]]),
  pack("forces","Forces and motion",
    ["Which unit measures force?","Newton",["Joule","Watt","Pascal-second"],"Force is measured in newtons."],
    ["A 4 kg mass accelerates at 3 m/s². Find the resultant force.","12 N",["1.33 N","7 N","0.75 N"],"Newton's second law: F=ma=4×3=12 N."],
    ["A 5 kg object experiences 20 N forward force and 5 N backward friction. Find its acceleration.","3 m/s²",["5 m/s²","4 m/s²","2 m/s²"],"Resultant=20−5=15 N; a=15/5=3 m/s².",["What is the resultant force?","15 N forward",["25 N forward","20 N forward","5 N backward"],"Subtract the opposing force from the forward force."]]),
];
export const advancedPhysics:TrailPack[]=[
  pack("mechanics","Mechanics",
    ["What is the gradient of a displacement–time graph?","Velocity",["Acceleration","Force","Momentum"],"Velocity is rate of change of displacement."],
    ["A body travels from rest with constant acceleration 3 m/s² for 4 s. Find its displacement.","24 m",["12 m","48 m","6 m"],"s=ut+½at²=0+½×3×16=24 m."],
    ["A 0.20 kg ball moving at 10 m/s reverses direction to 6 m/s in 0.040 s. What is the magnitude of mean resultant force?","80 N",["20 N","50 N","30 N"],"Taking initial direction positive, change in momentum=0.20(−6−10)=−3.2 kg m/s. Magnitude of mean force=3.2/0.040=80 N.",["Which signed velocity change is correct?","−16 m/s",["−4 m/s","+4 m/s","+16 m/s"],"The final velocity is −6 m/s; subtract +10 m/s."]]),
];

// Additional independent practice trails. Each item is deliberately scoped to
// common core concepts, with worked explanations and a separate method checkpoint
// where a calculation has an identifiable intermediate step.
foundationMaths.push(
  pack("ratios","Ratio and proportion",
    ["Share £45 in the ratio 2:3. What is the smaller share?","£18",["£15","£27","£30"],"There are five parts; each is £9. Two parts are £18.",["How many equal parts are there?","5",["2","3","6"],"Add the terms of the ratio."]],
    ["A recipe for 4 people uses 300 g flour. How much is needed for 10 people?","750 g",["600 g","120 g","900 g"],"300 ÷ 4 = 75 g per person; 75 × 10 = 750 g.",["Which scaling factor applies?","10/4",["4/10","10−4","10+4"],"Divide the new number of people by the original number."]],
    ["A map scale is 1:25 000. A route on the map measures 7.2 cm. What is the real distance in kilometres?","1.8 km",["18 km","0.18 km","180 km"],"7.2 × 25 000 = 180 000 cm = 1800 m = 1.8 km.",["Which represents the real distance in centimetres?","7.2 × 25 000",["7.2 ÷ 25 000","25 000 ÷ 7.2","7.2 × 250"],"Every centimetre on the map represents 25 000 centimetres."]]),
  pack("statistics","Statistics and data",
    ["Find the median of 3, 9, 4, 7, 11.","7",["4","6.8","9"],"Order the values 3, 4, 7, 9, 11. The third value is the median."],
    ["Four numbers have mean 12. Three are 7, 10 and 15. Find the fourth.","16",["12","20","15"],"The total is 4 × 12 = 48. Subtract 7+10+15 = 32 to obtain 16.",["What is the sum of all four numbers?","48",["12","32","3"],"The mean multiplied by the number of values gives the total."]],
    ["Group A has 12 pupils with mean score 8. Group B has 8 pupils with mean score 13. What is the combined mean?","10",["10.5","11","12"],"Total score = 12×8+8×13 = 200. Divide by 20 pupils to obtain 10.",["Which expression finds the total score?","12×8 + 8×13",["8 + 13","(8+13)×10","12+8+13"],"Weight each mean by the number of observations."]])
);
advancedMaths.push(
  pack("quadratics","Quadratic functions",
    ["Which is the discriminant of x² − 6x + 5 = 0?","16",["−16","36","56"],"b² − 4ac = 36 − 20 = 16."],
    ["Write x² − 8x + 11 in completed-square form.","(x − 4)² − 5",["(x − 4)² + 11","(x − 8)² − 5","(x + 4)² − 5"],"Expanding (x−4)² produces x²−8x+16; subtract 5.",["Which square gives the correct x coefficient?","(x − 4)²",["(x − 8)²","(x + 4)²","(x − 2)²"],"Half the coefficient of x is −4."]],
    ["For what values of k does x² + kx + 9 = 0 have two distinct real roots?","k < −6 or k > 6",["−6 < k < 6","k = ±6","k > 0"],"Discriminant k²−36 > 0, so |k|>6.",["What discriminant condition gives two distinct real roots?","k² − 36 > 0",["k² − 36 = 0","k² − 36 < 0","k − 36 > 0"],"A positive discriminant gives two distinct real roots."]]),
  pack("sequences","Sequences and series",
    ["Find the common difference of 5, 8, 11, 14, …","3",["5","8","11"],"Subtract any term from the next: 8−5=3."],
    ["Find the 10th term of an arithmetic sequence with first term 7 and common difference 4.","43",["47","40","36"],"u₁₀ = 7 + (10−1)×4 = 43.",["How many increments follow the first term?","9",["10","4","11"],"The first term has zero increments, so the tenth has nine."]],
    ["The first term of a geometric series is 3 and common ratio 2. Find the sum of its first five terms.","93",["48","96","63"],"Sum = 3(2⁵−1)/(2−1) = 93.",["Which terms should be summed?","3, 6, 12, 24, 48",["3, 5, 7, 9, 11","2, 4, 8, 16, 32","6, 12, 24, 48, 96"],"Multiply each preceding term by the common ratio of two."]])
);
foundationBiology.push(
  pack("inheritance-core","Inheritance and variation",
    ["Which cell structure contains most of a typical human cell's genetic material?","Nucleus",["Ribosome","Cell membrane","Golgi apparatus"],"Nuclear chromosomes contain most human cellular DNA."],
    ["In a simple monohybrid cross Aa × aa, what proportion of offspring are expected to be heterozygous?","1/2",["1/4","3/4","1"],"Gametes from Aa carry A or a; aa produces a gametes. Half the expected genotypes are Aa."],
    ["Two heterozygous parents carry a fully recessive allele. What is the expected probability of two independent offspring both showing the recessive phenotype?","1/16",["1/4","1/8","1/2"],"Each Aa × Aa cross gives aa with probability 1/4. Multiply independent probabilities: 1/4 × 1/4 = 1/16."]),
  pack("ecology-core","Ecology",
    ["What is a producer in a typical terrestrial food chain?","A green plant",["A fox","A mushroom","An earthworm"],"Green plants produce organic molecules by photosynthesis."],
    ["Why is less energy usually available to the next trophic level?","Energy is transferred to the surroundings during respiration and some biomass is not eaten",["All energy is destroyed by decomposers","Producers do not respire","Energy is recycled completely"],"Respiration transfers energy to the surroundings; uneaten and undigested biomass also limits transfer."],
    ["A field of 200 m² has a mean of 4 daisies per 0.25 m² quadrat. Estimate the population.","3200",["800","200","50"],"4 ÷ 0.25 = 16 daisies per m². Multiply by 200 = 3200.",["Which is the estimated density per m²?","16",["4","1","0.0625"],"Divide the mean count by quadrat area."]])
);
advancedBiology.push(
  pack("water-core","Water and biological molecules",
    ["What bond forms between amino acids during condensation?","Peptide bond",["Glycosidic bond","Hydrogen bond","Phosphodiester bond"],"A peptide bond links the amino and carboxyl groups with loss of water."],
    ["Why do water molecules exhibit cohesion?","Hydrogen bonds form between neighbouring water molecules",["Covalent bonds form between entire molecules","Water molecules are nonpolar","Water contains ionic sodium"],"Polar water molecules attract one another through hydrogen bonding."],
    ["Why does evaporative cooling remove heat from the skin?","Higher-energy water molecules escape, taking energy with them",["Water releases energy when vaporising","Evaporation increases the average kinetic energy of remaining water","Water forms glucose during evaporation"],"Vaporisation requires energy to overcome intermolecular attractions, removing heat from the skin."]),
  pack("gas-exchange","Gas exchange",
    ["What is the main gas exchanged from alveolar air into blood during normal breathing?","Oxygen",["Carbon dioxide","Nitrogen only","Methane"],"Oxygen diffuses from alveoli into blood down its partial-pressure gradient."],
    ["Why does a thin alveolar epithelium increase diffusion rate?","It reduces the diffusion distance",["It eliminates the concentration gradient","It makes every molecule larger","It stops ventilation"],"For a given area and gradient, diffusion rate increases as diffusion distance decreases."],
    ["A membrane's surface area doubles while thickness halves. If all other factors remain constant, by what factor does the predicted diffusion rate change?","4",["2","1","1/4"],"Diffusion rate is proportional to area divided by thickness, so 2/(1/2)=4.",["Which proportional relationship is relevant?","Rate ∝ area / thickness",["Rate ∝ area × thickness","Rate ∝ thickness / area","Rate ∝ thickness²"],"Fick's law relates diffusion rate positively to area and inversely to distance."]])
);
foundationChemistry.push(
  pack("atomic-structure","Atomic structure and periodicity",
    ["How many protons does an atom of atomic number 17 contain?","17",["18","35","0"],"Atomic number is the number of protons."],
    ["What is the electron arrangement in a neutral magnesium atom with atomic number 12?","2, 8, 2",["2, 8, 8","2, 6, 4","2, 10"],"There are 12 electrons: two in the first shell, eight in the second, two in the third."],
    ["An element has 75% isotope of mass 35 and 25% isotope of mass 37. Find its relative atomic mass.","35.5",["36","35.25","37"],"Weighted mean = 35×0.75 + 37×0.25 = 35.5.",["Which expression gives the weighted mean?","35×0.75 + 37×0.25",["(35+37)/2","35+37","35×0.25 + 37×0.75"],"Multiply each isotope mass by its fractional abundance."]]),
  pack("acids-core","Acids and salts",
    ["Which ion is produced in aqueous acidic solutions?","H⁺",["OH⁻","Na⁺ only","Cl⁻ only"],"Aqueous acids produce hydrogen ions."],
    ["What are the products of hydrochloric acid reacting with magnesium oxide?","Magnesium chloride and water",["Magnesium and chlorine","Magnesium hydroxide and hydrogen","Magnesium chloride and hydrogen"],"Acid + metal oxide → salt + water. MgO + 2HCl → MgCl₂ + H₂O."],
    ["A student has 20 cm³ of 0.10 mol/dm³ HCl. How much NaOH of the same concentration is required for complete neutralisation?","20 cm³",["10 cm³","40 cm³","2 cm³"],"HCl and NaOH react in a 1:1 ratio; equal concentrations require equal volumes."])
);
advancedChemistry.push(
  pack("redox-core","Redox reactions",
    ["What happens to the oxidation state of an atom when it is oxidised?","It increases",["It decreases","It always becomes zero","It cannot change"],"Oxidation is loss of electrons and an increase in oxidation state."],
    ["What is the oxidation state of sulfur in SO₄²⁻?","+6",["−2","+4","−6"],"Let sulfur have oxidation state x. x + 4(−2)=−2, hence x=+6."],
    ["In the reaction Fe²⁺ + Ce⁴⁺ → Fe³⁺ + Ce³⁺, which species is the oxidising agent?","Ce⁴⁺",["Fe²⁺","Fe³⁺","Ce³⁺"],"Ce⁴⁺ is reduced by gaining an electron; it oxidises Fe²⁺ to Fe³⁺."]),
  pack("kinetics-core","Reaction kinetics",
    ["What does the gradient of a concentration–time graph represent?","Rate of concentration change",["Activation energy","Equilibrium constant","Temperature"],"The derivative of concentration with respect to time is its rate of change."],
    ["Why does raising temperature usually increase reaction rate?","A larger fraction of particles has at least the activation energy",["All particles gain the same energy","Activation energy rises","Concentration always doubles"],"The energy distribution shifts so more collisions have sufficient energy."],
    ["A reactant concentration falls from 0.80 to 0.56 mol dm⁻³ in 12 s. Find the average rate of disappearance.","0.020 mol dm⁻³ s⁻¹",["0.24 mol dm⁻³ s⁻¹","0.047 mol dm⁻³ s⁻¹","0.67 mol dm⁻³ s⁻¹"],"Decrease = 0.24 mol dm⁻³; divide by 12 s.",["Which concentration change should be used?","0.80 − 0.56",["0.80 + 0.56","0.56 ÷ 0.80","0.80 × 0.56"],"Rate of disappearance is the magnitude of the decrease per unit time."]])
);
foundationPhysics.push(
  pack("energy-core","Energy transfers",
    ["Which energy store increases when an object is lifted?","Gravitational potential",["Chemical","Nuclear","Electrostatic only"],"Raising an object's height increases its gravitational potential energy."],
    ["Find the kinetic energy of a 2 kg object travelling at 5 m/s.","25 J",["10 J","50 J","5 J"],"Eₖ = ½mv² = ½×2×25 = 25 J.",["Which equation applies?","Eₖ = ½mv²",["Eₖ = mv","Eₖ = mgh","Eₖ = ½mv"],"Kinetic energy depends on the square of the speed."]],
    ["A motor takes in 400 J and transfers 280 J usefully. Find efficiency as a percentage.","70%",["30%","143%","72%"],"Efficiency = useful energy out / total energy in ×100 = 280/400 ×100 = 70%.",["Which ratio should be used?","280/400",["400/280","120/400","280/120"],"Compare useful output to total input."]]),
  pack("wave-core","Waves",
    ["What is the SI unit of frequency?","Hertz",["Metre","Watt","Joule"],"Frequency is the number of cycles per second, measured in hertz."],
    ["A wave has frequency 12 Hz and wavelength 0.50 m. Find its speed.","6.0 m/s",["24 m/s","12.5 m/s","0.042 m/s"],"v = fλ = 12 × 0.50 = 6.0 m/s."],
    ["A wave's speed stays constant and frequency triples. What happens to its wavelength?","It becomes one third as large",["It triples","It becomes nine times as large","It does not change"],"λ = v/f, so wavelength is inversely proportional to frequency at fixed speed."])
);
advancedPhysics.push(
  pack("circuits-core","Electric circuits",
    ["Which SI unit measures electrical resistance?","Ohm",["Coulomb","Volt","Ampere"],"Resistance is measured in ohms."],
    ["Two resistors of 4 Ω and 6 Ω are in series across a 5 V supply. Calculate the current.","0.50 A",["2.0 A","1.25 A","0.20 A"],"Total resistance = 10 Ω; I = V/R = 5/10 = 0.50 A.",["What is the total series resistance?","10 Ω",["2 Ω","24 Ω","2.4 Ω"],"Series resistances add."]],
    ["Two resistors of 6 Ω and 3 Ω are connected in parallel across 12 V. Find the total current.","6 A",["2 A","4 A","18 A"],"Branch currents are 12/6=2 A and 12/3=4 A; total =6 A.",["Which currents enter the junction sum?","2 A and 4 A",["6 A and 3 A","12 A and 12 A","0.5 A and 0.25 A"],"Each parallel branch has the full 12 V across it."]]),
  pack("wave-interference","Wave interference",
    ["What condition produces constructive interference for equal-frequency coherent waves?","Phase difference 0 or an integer multiple of 2π",["Phase difference π only","Any random phase difference","Different frequencies only"],"In-phase displacements add to produce constructive interference."],
    ["Two coherent waves emitted in phase, of wavelength 0.60 m, arrive with path difference 0.30 m. What kind of interference occurs?","Destructive",["Constructive","No superposition","Refraction only"],"The path difference is half a wavelength; the waves are in antiphase if emitted in phase."],
    ["Double slits are separated by 0.50 mm; the screen is 2.0 m away. Light wavelength is 600 nm. Estimate the fringe spacing.","2.4 mm",["0.24 mm","0.60 mm","24 mm"],"Using w = λD/s: (600×10⁻⁹×2)/(0.50×10⁻³) = 2.4×10⁻³ m.",["Which expression applies in the small-angle approximation?","λD/s",["λs/D","sD/λ","λ/(sD)"],"Fringe spacing increases with wavelength and screen distance, and decreases with slit separation."]])
);
