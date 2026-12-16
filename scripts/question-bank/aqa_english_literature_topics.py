"""AQA GCSE English Literature 8702 topics: each set text, poetry cluster and the unseen poetry questions,
under the specification's sections (1A Shakespeare, 1B the 19th-century novel, 2A modern prose or drama,
2B the poetry anthology, 2C unseen poetry). The codes under each section are ElevateU's.

A question is filed under the text it names; every optional question names its text in its heading and
wording. The 2021 and 2022 papers were adapted (1M modern texts, 1N the novel, 1P the anthology, and a
Paper 2 of Shakespeare and unseen poetry), so a paper's sections are read from its code and sitting."""

TEXTS = {
    "1A": [("Macbeth", r"Macbeth"), ("Romeo and Juliet", r"Romeo and Juliet"), ("The Tempest", r"The Tempest"),
           ("The Merchant of Venice", r"The Merchant of Venice"), ("Much Ado About Nothing", r"Much Ado About Nothing"),
           ("Julius Caesar", r"Julius Caesar")],
    "1B": [("The Strange Case of Dr Jekyll and Mr Hyde", r"Jekyll and (?:Mr )?Hyde|Stevenson"), ("A Christmas Carol", r"A Christmas Carol"),
           ("Great Expectations", r"Great Expectations"), ("Jane Eyre", r"Charlotte Bront[ëe]|Bront[ëe] presents|Jane Eyre:"),
           ("Frankenstein", r"Frankenstein|Mary Shelley|Shelley presents"), ("Pride and Prejudice", r"Pride and Prejudice|Austen"),
           ("The Sign of Four", r"The Sign of Four|Conan Doyle")],
    "2A": [("An Inspector Calls", r"An Inspector Calls|Priestley"), ("Blood Brothers", r"Blood Brothers|Willy Russell|Russell presents"),
           ("The History Boys", r"The History Boys|Alan Bennett|Bennett presents"), ("DNA", r"\bDNA\b|Dennis Kelly|Kelly presents"),
           ("The Curious Incident of the Dog in the Night-Time (play)", r"Curious Incident|Simon Stephens|Stephens presents"),
           ("A Taste of Honey", r"A Taste of Honey|Delaney"), ("Lord of the Flies", r"Lord of the Flies|Golding"),
           ("AQA Anthology: Telling Tales", r"Telling Tales"), ("Animal Farm", r"Animal Farm|Orwell"), ("Never Let Me Go", r"Never Let Me Go|Ishiguro"),
           ("Anita and Me", r"Anita and Me|Syal"), ("Pigeon English", r"Pigeon English|Kelman"),
           ("Leave Taking", r"Leave Taking|Pinnock"), ("My Name is Leon", r"My Name is Leon|de Waal"),
           ("Princess & the Hustler", r"Princess (?:&|and) the Hustler|Odimba")],
    "2B": [("Love and relationships", r"Love and relationships"), ("Power and conflict", r"Power and conflict"), ("Worlds and lives", r"Worlds and lives")],
}

TOPICS = {f"{sec}.{n}": [f"(?:{pat}):6"] for sec, items in TEXTS.items()
          for n, (title, pat) in enumerate(items, 1)}
TOPICS["2C"] = []      # filed by section_code alone

ADAPTED = {"June 2022", "November 2021"}


def topic_limits(code, q, session=None, **_):
    paper = code.split("/")[1]
    if paper == "1M":
        return ["2A"]
    if paper == "1N":
        return ["1B"]
    if paper == "1P":
        return ["2B"]
    if paper == "1":
        return ["1A", "1B"]
    if session in ADAPTED:              # Paper 2 of 2021–22: Shakespeare, then unseen poetry
        return ["2C"] if int(q) == 7 else ["1A"]
    return ["2A", "2B", "2C"]


def section_code(code, q, ref=None, session=None, **_):
    """Unseen poetry is the paper's last question, in two parts (27.1, 27.2; 28.1, 28.2 from 2025)."""
    return "2C" if ref and "." in ref and code.split("/")[1] == "2" else None

# Questions whose wording and heading name no text the patterns find (checked against the papers).
TOPIC_OVERRIDES = {
    ("8702/1", "Specimen set 1 (published 2014)", "02"): ["1A.2"],     # Lord Capulet: Romeo and Juliet
    ("8702/1", "Specimen set 1 (published 2014)", "05"): ["1A.5"],     # Claudio and Hero: Much Ado About Nothing
    ("8702/1M", "November 2021", "06"): ["2A.3"],                      # Mrs Lintott: The History Boys
}
