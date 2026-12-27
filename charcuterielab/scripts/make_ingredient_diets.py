"""Diet verdicts for every ingredient page -> content/dietary/ingredient-diets.json

Run from charcuterielab/:  python3 scripts/make_ingredient_diets.py

Each ingredient gets a verdict per diet: "safe", "check" (varies by brand or
recipe - read the label) or "skip", plus a one-line reason. Defaults come
from the ingredient frontmatter (category, role_group, allergens); OVERRIDES
below are the hand-checked exceptions. Edit this file, re-run it, then build:
the build fails if any ingredient is missing a verdict.

How we classify (shown on /dietary/how-we-classify/):
- safe  = nothing in the usual recipe breaks the diet
- check = some brands or recipes break it; the label tells you which
- skip  = the usual recipe breaks it
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)                       # charcuterielab/
REPO = os.path.dirname(SITE)
SRC = [os.path.join(REPO, "content", "ingredients"), os.path.join(SITE, "content", "ingredients")]
OUT = os.path.join(SITE, "content", "dietary", "ingredient-diets.json")

DIETS = ["gluten-free", "nut-free", "vegetarian", "vegan", "dairy-free",
         "low-lactose", "egg-free", "soy-free", "sesame-free", "fish-free", "shellfish-free", "kosher"]

def front(path):
    t = open(path, encoding="utf8").read()
    fm = t.split("---")[1]
    def g(k):
        m = re.search(r"^" + k + r":\s*(.*)$", fm, re.M)
        return m.group(1).strip().strip('"') if m else ""
    al = [a.strip().strip('"').lower() for a in g("allergens").strip("[]").split(",") if a.strip()]
    tags = [a.strip().strip('"').lower() for a in g("tags").strip("[]").split(",") if a.strip()]
    return dict(title=g("title"), cat=g("category"), role=g("role_group"), al=al, tags=tags)

# Cheeses whose traditional rules call for animal rennet. Sources: Vegetarian
# Society "usually not vegetarian" list (vegsoc.org/news/vegetarian-cheese/)
# and the Parmigiano-Reggiano specification (calf rennet).
ANIMAL_RENNET = {
    "parmigiano-reggiano": "The official recipe requires calf rennet.",
    "grana-padano": "Made like Parmigiano-Reggiano, with animal rennet.",
    "pecorino-romano": "Traditionally made with lamb rennet.",
    "gorgonzola": "Usually made with animal rennet (Vegetarian Society).",
    "gruyere": "Usually made with animal rennet. Look for a gruyère-style cheese labeled vegetarian.",
    "roquefort": "Usually made with animal rennet (Vegetarian Society).",
    "emmental": "Usually made with animal rennet. Some supermarket Swiss is vegetarian; check the label.",
    "raclette": "Usually made with animal rennet (Vegetarian Society).",
    "camembert": "Usually made with animal rennet. Some supermarket camembert is vegetarian; check the label.",
    "manchego": "Usually made with animal rennet. A few brands use vegetable rennet; check the label.",
    "parmesan-crisps": "Made from Parmigiano-Reggiano or parmesan, usually with animal rennet.",
}
# acid- or culture-set fresh cheeses (Vegetarian Society "usually vegetarian")
ACID_SET = {"ricotta", "mascarpone", "cream-cheese"}

SAFE_BASES = {"rice-crackers", "cassava-crackers", "chickpea-crackers", "plantain-chips", "tortilla-chips",
              "tostada-rounds", "root-vegetable-chips", "vegetable-bases", "socca", "matzo", "water-crackers",
              "flaxseed-crackers", "papadum", "baguette", "sourdough", "ciabatta", "pita-chips", "grissini",
              "lavash", "pane-carasau", "friselle", "taralli", "melba-toast", "saltines", "crostini",
              "olive-oil-crackers", "rosemary-crackers", "seeded-crackers", "sesame-crackers", "rye-crispbread",
              "everything-crackers", "whole-wheat-crackers", "pretzel-crisps", "focaccia"}
HONEY = re.compile(r"honey")

def verdicts(slug, f):
    al, cat, role = f["al"], f["cat"], f["role"]
    has = lambda *xs: any(x in al for x in xs)
    plant_cheese = role == "Plant-based"
    meat = cat == "Cured Meat & Seafood"
    fish = has("fish", "shellfish") or (meat and role == "Smoked & tinned fish")
    v = {}

    # ---------------- gluten-free
    if has("gluten", "wheat", "rye", "oats"):
        v["gluten-free"] = ("skip", "Contains " + ", ".join(a for a in al if a in ("wheat", "rye", "oats", "gluten")) + ".")
    elif cat == "Crackers & Breads":
        v["gluten-free"] = ("check", "Naturally free of wheat, but buy a box labeled gluten-free: some share lines with wheat.")
    elif meat and role in ("Dry-cured ham", "Air-dried whole muscle", "Cured fat"):
        v["gluten-free"] = ("safe", "Whole-muscle cured meat: meat, salt and time.")
    elif meat and role == "Smoked & tinned fish":
        v["gluten-free"] = ("safe", "Plain cured or smoked fish has no gluten. Check tins packed in sauce.")
    elif meat:
        v["gluten-free"] = ("check", "Most are gluten-free, but some brands add wheat-based binders or seasonings. Read the label.")
    elif cat == "Cheese" and plant_cheese:
        v["gluten-free"] = ("check", "Plant cheeses vary; some use wheat-based thickeners.")
    elif cat == "Cheese":
        v["gluten-free"] = ("safe", "Plain cheese is naturally gluten-free.")
    elif role == "Candied & spiced nuts":
        v["gluten-free"] = ("check", "Coatings and seasonings can contain wheat. Read the label.")
    else:
        v["gluten-free"] = ("safe", "No gluten in the usual recipe.")

    # ---------------- nut-free
    if has("tree nuts", "peanuts"):
        v["nut-free"] = ("skip", "Contains " + " and ".join(a for a in al if a in ("tree nuts", "peanuts")) + ".")
    elif cat == "Nuts & Seeds":
        v["nut-free"] = ("check", "Seeds are nut-free, but many are packed with nuts. Look for a nut-free facility statement.")
    elif role in ("Chocolate & sweets", "Dessert base"):
        v["nut-free"] = ("check", "Often made on lines shared with nuts. Check the 'may contain' line.")
    else:
        v["nut-free"] = ("safe", "No nuts in the usual recipe.")

    # ---------------- vegetarian
    if meat and fish:
        v["vegetarian"] = ("skip", "Fish or seafood.")
    elif meat:
        v["vegetarian"] = ("skip", "Meat.")
    elif has("fish", "shellfish"):
        v["vegetarian"] = ("skip", "Contains fish or seafood.")
    elif slug in ANIMAL_RENNET:
        v["vegetarian"] = ("skip", ANIMAL_RENNET[slug])
    elif cat == "Cheese" and (plant_cheese or slug in ACID_SET):
        v["vegetarian"] = ("safe", "No rennet: set with acid or cultures." if not plant_cheese else "Plant-based, no animal ingredients.")
    elif cat == "Cheese":
        v["vegetarian"] = ("check", "Rennet varies by brand. Look for 'vegetarian', 'microbial' or 'vegetable rennet' on the label.")
    else:
        v["vegetarian"] = ("safe", "No meat or fish in the usual recipe.")

    # ---------------- dairy-free
    if cat == "Cheese" and not plant_cheese:
        v["dairy-free"] = ("skip", "Made from milk.")
    elif has("dairy"):
        v["dairy-free"] = ("skip", "Contains milk.")
    elif cat == "Crackers & Breads" and slug not in SAFE_BASES:
        v["dairy-free"] = ("check", "Some recipes add butter, whey or milk powder.")
    elif meat and role in ("Salami", "Cooked sausage & deli", "Spreadable"):
        v["dairy-free"] = ("check", "Some brands add milk powder or lactose as a binder.")
    else:
        v["dairy-free"] = ("safe", "No milk in the usual recipe.")

    # ---------------- vegan
    if v["vegetarian"][0] == "skip":
        v["vegan"] = ("skip", v["vegetarian"][1])
    elif cat == "Cheese" and not plant_cheese:
        v["vegan"] = ("skip", "Made from milk.")
    elif has("dairy"):
        v["vegan"] = ("skip", "Contains milk.")
    elif has("egg", "eggs"):
        v["vegan"] = ("skip", "Contains egg.")
    elif HONEY.search(slug) or role == "Honey":
        v["vegan"] = ("skip", "Honey isn't vegan.")
    elif v["dairy-free"][0] == "check":
        v["vegan"] = ("check", v["dairy-free"][1])
    else:
        v["vegan"] = ("safe", "Plant-based in the usual recipe.")
    v.update(more_verdicts(slug, f, v, plant_cheese, meat))
    return v

# 26 Dec 2026: lactose, five more allergens and kosher.
# Lactose: ripened cheese loses most of its lactose; fresh cheese keeps it (NIDDK).
LOW_LACTOSE = {"gouda", "edam", "baby-swiss", "swiss-cheese", "jarlsberg", "raclette", "provolone", "monterey-jack",
               "colby-jack", "muenster", "garrotxa", "midnight-moon", "ossau-iraty", "pecorino-toscano", "roncal",
               "drunken-goat", "tomme-de-savoie", "fontina", "cheddar-crisps", "parmesan-crisps", "cheese-straws"}
FRESH_CHEESE = {"cream-cheese", "ricotta", "mascarpone", "burrata", "stracciatella", "queso-fresco", "fresh-chevre",
                "boursin", "cranberry-goat-cheese", "brunost", "fresh-mozzarella", "mozzarella-pearls"}
# Kosher: pork is out, and so are shellfish and fish without fins and scales.
NOT_PORK = {"beef-jerky", "biltong", "bresaola", "bundnerfleisch", "cecina", "pastirma", "pastrami", "lebanon-bologna",
            "smoked-turkey", "duck-prosciutto", "smoked-duck-breast", "chicken-liver-pate", "meat-sticks"}
BUGS = {"raspberries", "blackberries", "berries", "strawberries", "blueberries", "asparagus", "broccoli-florets",
        "cauliflower", "belgian-endive", "fresh-basil", "fresh-mint", "fresh-thyme", "rosemary-sprigs", "edible-flowers"}
NO_EGG = {"candied-ginger", "cocoa-nibs", "halva", "marrons-glaces", "labneh", "tzatziki", "pesto", "socca", "crostini",
          "friselle", "lavash", "pita-bread", "turkish-delight"}
GRAPE = {"balsamic-glaze", "saba", "champagne-grapes-wine", "brandied-cherries"}

def more_verdicts(slug, f, v, plant_cheese, meat):
    al, cat, role = f["al"], f["cat"], f["role"]
    has = lambda *xs: any(x in al for x in xs)
    bread = cat == "Crackers & Breads"
    dip = role == "Dips & spreads"
    choc = role in ("Chocolate & sweets", "Dessert base")
    out = {}
    # low-lactose
    if slug in LOW_LACTOSE:
        out["low-lactose"] = ("safe", "Ripened, so most of the lactose is gone. Look for 0 g sugar on the label.")
    elif slug in FRESH_CHEESE:
        out["low-lactose"] = ("skip", "Fresh or whey-based, so it keeps more lactose. Look for a lactose-free version.")
    elif cat == "Cheese" and plant_cheese:
        out["low-lactose"] = ("safe", "Made without milk.")
    elif cat == "Cheese" and role == "Aged & hard":
        out["low-lactose"] = ("safe", "Hard and aged, so it's low in lactose.")
    elif cat == "Cheese":
        out["low-lactose"] = ("check", "Ripened, so usually lower than fresh cheese. It varies: check the sugar line and start small.")
    elif v["dairy-free"][0] == "check":
        out["low-lactose"] = ("check", v["dairy-free"][1])
    elif has("dairy") and bread:
        out["low-lactose"] = ("check", "Contains a little butter, milk or whey.")
    elif has("dairy"):
        out["low-lactose"] = ("skip", "Made with milk, cream or soft cheese.")
    else:
        out["low-lactose"] = ("safe", "No milk in the usual recipe.")
    # egg
    if has("egg", "eggs"):
        out["egg-free"] = ("skip", "Contains egg.")
    elif slug in NO_EGG:
        out["egg-free"] = ("safe", "No egg in the usual recipe.")
    elif role == "Bread" or choc or slug in ("cheese-straws", "nut-brittle", "candied-pecans", "spiced-nut-mix"):
        out["egg-free"] = ("check", "Some recipes add egg, or brush it on for shine.")
    elif dip and has("dairy"):
        out["egg-free"] = ("check", "Some versions are made with mayonnaise, which contains egg.")
    else:
        out["egg-free"] = ("safe", "No egg in the usual recipe.")
    # soy
    if has("soy"):
        out["soy-free"] = ("skip", "Usually contains soy or soy lecithin. Some brands don't, so read the label.")
    elif bread or choc:
        out["soy-free"] = ("check", "Many brands use soy flour, soybean oil or soy lecithin.")
    elif dip or (cat == "Cheese" and plant_cheese):
        out["soy-free"] = ("check", "Store-bought versions can contain soybean oil or soy protein.")
    elif meat and role in ("Cooked sausage & deli", "Air-dried whole muscle", "Spreadable"):
        out["soy-free"] = ("check", "Some brands add soy protein or a soy sauce marinade.")
    else:
        out["soy-free"] = ("safe", "No soy in the usual recipe.")
    # sesame
    if has("sesame"):
        out["sesame-free"] = ("skip", "Contains sesame.")
    elif bread:
        out["sesame-free"] = ("check", "Some brands add sesame seeds or flour, or share a line with sesame.")
    elif dip or role in ("Salt & spice", "Seeds & blends", "Candied & spiced nuts"):
        out["sesame-free"] = ("check", "Some versions use tahini, sesame oil or seeds.")
    else:
        out["sesame-free"] = ("safe", "No sesame in the usual recipe.")
    # fish and shellfish
    if has("fish") or (meat and role == "Smoked & tinned fish" and not has("shellfish")):
        out["fish-free"] = ("skip", "Fish, or made with fish.")
    elif meat and role == "Smoked & tinned fish":
        out["fish-free"] = ("check", "Shellfish, not finned fish, but often packed on the same lines.")
    else:
        out["fish-free"] = ("safe", "No fish in the usual recipe.")
    if has("shellfish"):
        out["shellfish-free"] = ("skip", "Shellfish, or made with shellfish.")
    elif meat and role == "Smoked & tinned fish":
        out["shellfish-free"] = ("check", "Fish, not shellfish, but often sold or packed next to it.")
    else:
        out["shellfish-free"] = ("safe", "No shellfish in the usual recipe.")
    # kosher
    if meat and role == "Smoked & tinned fish" and has("shellfish"):
        out["kosher"] = ("skip", "Shellfish and octopus aren't kosher.")
    elif meat and role == "Smoked & tinned fish":
        out["kosher"] = ("check", "Fish: needs a kosher symbol. Fine on a dairy board, not with meat.")
    elif meat and slug in NOT_PORK:
        out["kosher"] = ("check", "Meat: buy only with a kosher symbol, and keep it off a dairy board.")
    elif meat:
        out["kosher"] = ("skip", "Usually pork. Look for a kosher beef or turkey version.")
    elif cat == "Cheese" and not plant_cheese:
        out["kosher"] = ("check", "Dairy: needs a kosher symbol, and stays off a meat board.")
    elif has("shellfish"):
        out["kosher"] = ("skip", "Made with shellfish.")
    elif slug in BUGS:
        out["kosher"] = ("check", "Pareve when fresh. Wash well and check for insects.")
    elif cat in ("Vegetables",) or role in ("Fresh fruit", "Citrus", "Tropical fruit"):
        out["kosher"] = ("safe", "Fresh and whole, so pareve. Good on either board.")
    elif has("dairy"):
        out["kosher"] = ("check", "Contains dairy: needs a kosher symbol, and stays off a meat board.")
    elif slug in GRAPE:
        out["kosher"] = ("check", "Made from grapes or wine, so it needs kosher certification.")
    else:
        out["kosher"] = ("check", "Usually pareve. Look for a kosher symbol with no D or meat mark.")
    return out

# Hand-checked exceptions: {slug: {diet: (verdict, reason)}}
OVERRIDES = {
    # gluten
    "vegetable-bases": {"gluten-free": ("safe", "Sliced vegetables: no gluten.")},
    "cheddar-crisps": {"gluten-free": ("safe", "100% baked cheese in most brands."),
                       "vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "parmesan-crisps": {"gluten-free": ("safe", "100% baked cheese in most brands.")},
    "socca": {"gluten-free": ("safe", "Made at home from chickpea flour, water and oil.")},
    "pao-de-queijo": {"gluten-free": ("safe", "Made with tapioca flour, not wheat."),
                      "vegetarian": ("check", "Often made with parmesan, usually animal rennet. Use a vegetarian hard cheese.")},
    "muhammara": {"gluten-free": ("check", "Traditional recipes thicken it with breadcrumbs.")},
    "romesco": {"gluten-free": ("check", "Traditional recipes thicken it with toasted bread.")},
    "chili-oil": {"gluten-free": ("check", "Some chili crisps contain soy sauce made with wheat."),
                  "vegetarian": ("check", "Some chili crisps contain dried shrimp."),
                  "vegan": ("check", "Some chili crisps contain dried shrimp.")},
    "dark-chocolate": {"gluten-free": ("check", "Some bars contain barley malt or cookie pieces."),
                       "vegan": ("check", "Many dark chocolates contain milk. Look for one with no milk listed."),
                       "dairy-free": ("check", "Many dark chocolates contain milk. Look for one with no milk listed.")},
    "amaretti": {"gluten-free": ("check", "Traditional amaretti are flourless. Some brands add wheat.")},
    "mango-chutney": {"gluten-free": ("check", "Some brands use malt vinegar, made from barley.")},
    "whole-grain-mustard": {"gluten-free": ("check", "Some brands use beer or malt vinegar.")},
    "dijon-mustard": {"gluten-free": ("check", "Most are gluten-free; a few use malt vinegar.")},
    "honey-mustard": {"gluten-free": ("check", "Most are gluten-free; a few use malt vinegar.")},
    "pimento-cheese": {"gluten-free": ("check", "Store-bought tubs can contain thickeners. Read the label."),
                       "vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "bacon-jam": {"gluten-free": ("check", "Some recipes use beer or soy sauce.")},
    "kimchi": {"gluten-free": ("check", "Some brands use wheat flour paste or soy sauce.")},
    "medjool-dates": {"gluten-free": ("safe", "Whole dates are gluten-free. Chopped dates are sometimes dusted with oat flour.")},
    "sea-salt-caramels": {"gluten-free": ("check", "Most are gluten-free; check for malt or wheat.")},
    "chocolate-hazelnut-spread": {"gluten-free": ("check", "Usually gluten-free; check the label.")},
    "everything-bagel-seasoning": {"gluten-free": ("check", "Usually gluten-free; some blends are packed in shared facilities.")},
    "black-forest-ham": {"gluten-free": ("safe", "Whole-muscle ham. Check pre-sliced packs for added glazes.")},
    "prosciutto-cotto": {"gluten-free": ("check", "Cooked ham can have added binders. Read the label.")},
    "tinned-octopus": {"gluten-free": ("check", "Plain octopus is gluten-free; check tins packed in sauce.")},
    "sardines": {"gluten-free": ("check", "Plain sardines are gluten-free; check tins packed in sauce.")},
    "tinned-mackerel": {"gluten-free": ("check", "Plain mackerel is gluten-free; check tins packed in sauce.")},
    "truffle-cheese": {"gluten-free": ("check", "Flavored cheese: check the added ingredients.")},
    # nuts
    "pink-peppercorns": {"nut-free": ("check", "Pink peppercorns are in the cashew family. Guests allergic to cashews or pistachios can react.")},
    "pumpkin-seeds": {"nut-free": ("check", "A good nut swap. Buy a bag made in a nut-free facility.")},
    "sunflower-seeds": {"nut-free": ("check", "A good nut swap. Buy a bag made in a nut-free facility.")},
    "pesto": {"vegetarian": ("check", "Classic pesto uses Parmigiano-Reggiano, made with animal rennet. Some jars use vegetarian cheese.")},
    "gougeres": {"vegetarian": ("check", "Usually made with gruyère or parmesan, often animal rennet. Use a vegetarian hard cheese.")},
    "whipped-feta": {"vegetarian": ("check", "Feta rennet varies by brand. Look for 'vegetarian' on the label.")},
    "tapenade": {"vegetarian": ("check", "Many recipes add anchovies; others are just olives and capers. Check the label."),
                 "vegan": ("check", "Many recipes add anchovies; others are just olives and capers. Check the label.")},
    "mortadella": {"nut-free": ("check", "Many brands add pistachios; plain mortadella exists. Check the label.")},
    "graham-crackers": {"vegan": ("check", "Many graham crackers contain honey.")},
    "candied-pecans": {"vegan": ("check", "Often coated with butter or egg white."), "dairy-free": ("check", "Often coated with butter.")},
    "spiced-nut-mix": {"vegan": ("check", "Some mixes use butter or egg white."), "dairy-free": ("check", "Some mixes use butter.")},
    "nut-brittle": {"vegan": ("check", "Most brittle uses butter."), "dairy-free": ("check", "Most brittle uses butter.")},
    "baba-ganoush": {"vegan": ("check", "Usually vegan; some versions add yogurt."), "dairy-free": ("check", "Usually dairy-free; some versions add yogurt.")},
    # 25 unique ingredients (13 Oct 2026)
    "lap-cheong": {"gluten-free": ("check", "Most brands use soy sauce made with wheat. Read the label.")},
    "biltong": {"gluten-free": ("check", "Some cures use malt vinegar or Worcestershire sauce. Read the label.")},
    "pastirma": {"gluten-free": ("check", "The spice paste is usually just fenugreek, garlic and paprika, but recipes vary. Read the label.")},
    "brunost": {"vegetarian": ("check", "A whey cheese: no rennet is added to brunost itself, but the whey comes from rennet cheesemaking.")},
    "tortas-de-aceite": {"dairy-free": ("safe", "The original recipe is olive oil, flour, sugar, sesame, anise and salt."),
                         "vegan": ("safe", "The original recipe has no dairy or eggs. Check flavored versions.")},
    "lupini-beans": {"nut-free": ("check", "Lupin is a legume related to peanuts. Some people with peanut allergies react to it.")},
    "baru-nuts": {"nut-free": ("skip", "Sold and packed as a nut. Treat it as a nut allergen.")},
    "pistachio-cream": {"gluten-free": ("check", "Usually gluten-free; some brands are made on shared lines.")},
    "cured-egg-yolks": {"vegetarian": ("safe", "Eggs, salt and sugar. Fine for vegetarians who eat eggs.")},
    "pickled-quail-eggs": {"vegetarian": ("safe", "Eggs and brine. Fine for vegetarians who eat eggs.")},
    "cajeta": {"gluten-free": ("safe", "Goat's milk and sugar. Liquor-flavored envinada versions can vary.")},
    # 25 common US ingredients (2 Nov 2026)
    "beef-jerky": {"gluten-free": ("check", "Many marinades use soy sauce made with wheat. Look for a gluten-free label.")},
    "cocktail-shrimp": {"gluten-free": ("safe", "Plain cooked shrimp has no gluten. Check the cocktail sauce label.")},
    "ranch-dip": {"gluten-free": ("check", "Most ranch is gluten-free, but some mixes and dips use wheat-based thickeners. Read the label.")},
    "french-onion-dip": {"gluten-free": ("check", "Most tubs are gluten-free, but some onion soup mixes contain wheat. Read the label.")},
    "kettle-chips": {"gluten-free": ("check", "Plain kettle chips are potatoes, oil and salt, but flavored ones can contain wheat or malt vinegar."),
                     "dairy-free": ("safe", "Plain and sea salt chips have no milk. Cheese and sour cream flavors do."),
                     "vegan": ("safe", "Plain and sea salt chips are vegan. Cheese and sour cream flavors aren't.")},
    # 74 new ingredients (29 Nov 2026)
    "piave": {"vegetarian": ("skip", "Made with animal rennet under the DOP rules.")},
    "sottocenere": {"vegetarian": ("check", "Rennet varies; the classic recipe uses animal rennet. Check the label.")},
    "turron": {"gluten-free": ("check", "Hard Alicante turrón often sits on a thin wafer that can contain wheat. Jijona is usually gluten-free.")},
    "turkish-delight": {"vegetarian": ("check", "Traditional lokum uses starch, but some brands add gelatin. Check the label."),
                        "vegan": ("check", "Traditional lokum uses starch, but some brands add gelatin. Check the label."),
                        "nut-free": ("check", "Many flavors contain pistachios or hazelnuts, and plain ones are often made on shared lines.")},
    "french-macarons": {"gluten-free": ("check", "Shells are made with almond flour, not wheat, but fillings and bakeries vary.")},
    "chocolate-truffles": {"gluten-free": ("check", "Usually gluten-free; some coatings use cookie crumbs or malt.")},
    "peppermint-bark": {"gluten-free": ("check", "Usually gluten-free; some versions add cookie pieces.")},
    "toffee": {"gluten-free": ("check", "Most toffee is gluten-free; check for malt or shared lines.")},
    "queso": {"gluten-free": ("check", "Some jarred queso uses wheat-based thickeners. Read the label."),
              "vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "spinach-artichoke-dip": {"gluten-free": ("check", "Some store-bought dips use flour as a thickener. Read the label."),
                              "vegetarian": ("check", "Usually made with Parmesan, which uses animal rennet. Look for a vegetarian version.")},
    "buffalo-chicken-dip": {"vegetarian": ("skip", "Made with chicken."), "vegan": ("skip", "Made with chicken and dairy."),
                            "gluten-free": ("check", "Most are gluten-free, but check ranch, dressings and thickeners.")},
    "crab-dip": {"vegetarian": ("skip", "Made with crab or imitation crab (fish)."), "vegan": ("skip", "Made with seafood and dairy."),
                 "gluten-free": ("check", "Imitation crab often contains wheat starch. Check the label.")},
    "pickle-dip": {"gluten-free": ("check", "Usually gluten-free; some pickle brines use malt vinegar.")},
    "cheese-ball": {"vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "port-wine-cheese": {"vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "beer-cheese": {"vegetarian": ("check", "Cheese rennet varies by brand. Look for 'vegetarian' on the label.")},
    "lebanon-bologna": {"gluten-free": ("check", "Usually gluten-free, but some brands add binders. Read the label.")},
    "chicken-liver-pate": {"gluten-free": ("check", "Usually gluten-free; some pâtés add breadcrumbs or flour.")},
    "dolmas": {"vegetarian": ("check", "Rice-filled dolmas are vegetarian; some versions contain ground meat."),
               "vegan": ("check", "Rice-filled dolmas are usually vegan; some versions contain meat.")},
    "stuffed-cherry-peppers": {"vegetarian": ("skip", "Usually stuffed with prosciutto."), "vegan": ("skip", "Stuffed with prosciutto and cheese.")},
    "pickled-herring": {"dairy-free": ("check", "Herring in wine sauce is dairy-free; cream-sauce herring is not.")},
    "guacamole": {"dairy-free": ("check", "Classic guacamole is dairy-free; some store-bought versions add sour cream.")},
    "chocolate-covered-strawberries": {"dairy-free": ("check", "Milk and white chocolate contain milk; some dark chocolate doesn't. Check the chocolate."),
                                       "vegan": ("check", "Vegan only if dipped in dairy-free dark chocolate.")},
}
# 26 Dec 2026: exceptions for the new columns, merged into OVERRIDES.
MORE = {
    "cotija": {"low-lactose": ("check", "Aged cotija is low; younger, softer cotija has more.")},
    "whipped-feta": {"low-lactose": ("check", "Feta is lower than fresh cheese, but many recipes add cream cheese or yogurt.")},
    "dark-chocolate": {"low-lactose": ("check", "Many dark chocolates contain a little milk. Look for one with no milk listed.")},
    "chocolate-covered-strawberries": {"low-lactose": ("check", "Milk and white chocolate contain milk; some dark chocolate doesn't.")},
    "pesto": {"low-lactose": ("safe", "The cheese in pesto is hard and aged.")},
    "truffle-honey": {"low-lactose": ("safe", "No milk in the usual recipe.")},
    "grana-padano": {"egg-free": ("check", "Often made with lysozyme, a protein from egg white. It's named on the label.")},
    "provolone": {"egg-free": ("check", "Some brands use lysozyme, a protein from egg white. It's named on the label.")},
    "aged-provolone": {"egg-free": ("check", "Some brands use lysozyme, a protein from egg white. It's named on the label.")},
    "asiago": {"egg-free": ("check", "Some makers use lysozyme, a protein from egg white. It's named on the label.")},
    "parmesan-crisps": {"egg-free": ("check", "Some are made with Grana Padano or similar cheese, which can contain egg lysozyme.")},
    "rice-crackers": {"soy-free": ("skip", "Many are glazed with soy sauce. Plain rice crackers exist.")},
    "baguette": {"egg-free": ("safe", "Flour, water, yeast and salt.")},
    "ciabatta": {"egg-free": ("safe", "Flour, water, yeast, salt and olive oil.")},
    "sourdough": {"egg-free": ("safe", "Flour, water and salt.")},
    "tapenade": {"fish-free": ("check", "Many recipes add anchovies; others are just olives and capers. Check the label."),
                 "kosher": ("check", "Pareve, but often made with anchovies, so keep it off a meat board unless it's fish-free.")},
    "kimchi": {"fish-free": ("skip", "Usually made with fish sauce. Vegan kimchi isn't."),
               "shellfish-free": ("check", "Often made with salted shrimp. Vegan kimchi isn't."),
               "kosher": ("check", "Often made with fish sauce and shrimp. Only buy it with a kosher symbol.")},
    "beer-cheese": {"fish-free": ("check", "Many recipes use Worcestershire sauce, which contains anchovies.")},
    "pimento-cheese": {"fish-free": ("check", "Some recipes use Worcestershire sauce, which contains anchovies.")},
    "cheese-ball": {"fish-free": ("check", "Many recipes use Worcestershire sauce, which contains anchovies.")},
    "meat-sticks": {"fish-free": ("check", "Some brands use Worcestershire sauce, which contains anchovies.")},
    "beef-jerky": {"fish-free": ("check", "Many marinades use Worcestershire sauce, which contains anchovies.")},
    "biltong": {"fish-free": ("check", "Some cures use Worcestershire sauce, which contains anchovies.")},
    "bacon-jam": {"fish-free": ("check", "Some recipes use Worcestershire sauce, which contains anchovies."),
                  "kosher": ("skip", "Made with pork bacon.")},
    "buffalo-chicken-dip": {"fish-free": ("check", "Some recipes use Worcestershire sauce, which contains anchovies."),
                            "kosher": ("skip", "Mixes chicken and cheese, which kosher rules keep apart.")},
    "crab-dip": {"fish-free": ("check", "Imitation crab is made from fish.")},
    "chili-oil": {"shellfish-free": ("check", "Some chili crisps contain dried shrimp.")},
    "caviar": {"kosher": ("skip", "Sturgeon isn't accepted as a kosher fish. Certified salmon roe is the swap.")},
    "stuffed-cherry-peppers": {"kosher": ("skip", "Usually stuffed with prosciutto and cheese.")},
    "morcilla": {"kosher": ("skip", "Pork and blood, neither of them kosher.")},
    "gougeres": {"low-lactose": ("check", "The cheese is low in lactose, but the dough can contain milk.")},
    "dolmas": {"kosher": ("check", "Rice-filled dolmas are usually pareve. Look for a kosher symbol.")},
}
for _slug, _v in MORE.items():
    OVERRIDES.setdefault(_slug, {}).update(_v)

def main():
    files = {}
    for d in SRC:
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.endswith(".md"):
                    files[f[:-3]] = os.path.join(d, f)
    out, unknown = {}, []
    for slug in sorted(files):
        f = front(files[slug])
        v = verdicts(slug, f)
        for k, val in OVERRIDES.get(slug, {}).items():
            v[k] = val
        out[slug] = {d: {"v": v[d][0], "why": v[d][1]} for d in DIETS}
    for key in OVERRIDES:
        base = key
        if base not in files:
            unknown.append(key)
    if unknown:
        sys.exit("Unknown slugs in OVERRIDES: " + ", ".join(unknown))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8", newline="\n") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    from collections import Counter
    for d in DIETS:
        c = Counter(out[s][d]["v"] for s in out)
        print(f"{d:12} safe {c['safe']:3}  check {c['check']:3}  skip {c['skip']:3}")
    print(f"{len(out)} ingredients -> {os.path.relpath(OUT, REPO)}")

if __name__ == "__main__":
    main()
