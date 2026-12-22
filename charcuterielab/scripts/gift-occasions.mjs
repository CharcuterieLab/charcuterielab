// Year-round gift guides and the "Skip it if" lines (21 Dec 2026, visitor audit).
// OCCASION_GUIDES are added to GUIDES in gifts.mjs and use the same fields.
// quiet: true leaves out the book box and gift card (sympathy page).
// SKIP_IF says who each gift is wrong for. A pick can override it with `skip`.
// Every pick reuses a product already sourced in gifts.mjs ITEMS: no new links.

const METHOD = (checked) => `Prices are typical ranges, checked ${checked}. We have no paid relationship with any brand below. We wrote the Charcuterie Lab books. Links to Amazon are affiliate links.`;

export const occasionGuides = (checked) => [
  {
    slug: "wedding",
    card: "Wedding gifts for food lovers",
    cardLine: "14 wedding gifts, off the registry",
    image: "/images/50-boards-19-wedding-and-shower.webp",
    seoTitle: "Charcuterie Wedding Gifts: 14 Ideas for Couples Who Host",
    h1: "Charcuterie wedding gifts: 14 ideas for couples who host",
    kicker: "Gift guide · Weddings",
    description: "14 charcuterie wedding gifts, from engraved cheese boards and French knives to a cheese club, plus when to send a wedding gift and who should skip each one.",
    quick: "",
    intro: "Check the registry first. If it's empty, picked over or just not you, a serving board or a good knife set is a safe step away from it: every couple feeds people, and few buy themselves a nice one. Here are 14, most of them under $75, with a line on who should skip each.",
    method: METHOD(checked),
    picks: [
      { group: "Boards to keep", item: "mgOak", best: "Best overall", why: "An FSC-certified oak board with a glass decanter, about $55 to $68 with a monogram engraved. It reads as one finished gift, and they'll use both on the first night they host." },
      { group: "Boards to keep", item: "ugMap", best: "Most personal", why: "The street map around their wedding venue or first home, engraved into the wood. Rated 4.9 from 107 reviews." },
      { group: "Boards to keep", item: "ugRecipe", best: "Best from family", why: "A grandmother's or parent's recipe, in the original handwriting, engraved into the board. The gift only a relative can give, about $100." },
      { group: "Boards to keep", item: "engraved", best: "Best classic board" },
      { group: "Boards to keep", item: "ugMonogram", best: "Best for a new last name" },
      { group: "Knives and serveware", item: "laguiole", best: "Best knives to give" },
      { group: "Knives and serveware", item: "boska", best: "Best everyday knives" },
      { group: "Knives and serveware", item: "dome", best: "Best under $30", why: "Looks like a registry gift for about $22 to $30, and it keeps a cut wedge covered while it comes to room temperature. A good shower gift too." },
      { group: "Knives and serveware", item: "slate", best: "Best shower gift", why: "Two black slate boards with chalk for $25 to $32, enough to serve cheese on one and meat on the other." },
      { group: "Food for after the honeymoon", item: "murraysClub", best: "Best gift that isn't a thing", why: "About $70 a month, chosen by Murray's cheesemongers. Start it the month after the wedding so the first box doesn't land while they're away." },
      { group: "Food for after the honeymoon", item: "zingCheese", best: "Best group gift", why: "$250 for three months, prepaid, so a table of friends can split it and there's nothing for the couple to cancel." },
      { group: "Food for after the honeymoon", item: "murraysCard", best: "Best if you don't know their taste" },
      { group: "Books", book: "two", best: "Best book for newlyweds", why: "Twenty-five boards sized for two people, with the shopping list and amounts for each. Tuck it under a board." },
      { group: "Books", book: "main", best: "Best book for hosts", why: "Fifty complete boards with shopping lists and amounts, including a wedding and shower board." }
    ],
    extra: {
      title: "When and how to send it",
      body: "<ul><li><strong>Send it early.</strong> The Emily Post Institute suggests sending a gift soon after the invitation arrives, and within three months of the wedding at the latest. The old idea that you have a year isn't theirs.</li><li><strong>Ship it to their home.</strong> Boards are heavy, and nobody wants to carry one home from a reception.</li><li><strong>Allow time for engraving.</strong> Plan on one to two weeks, and check how the couple writes their names before you order.</li><li><strong>Spend what suits you.</strong> The Emily Post Institute says there's no set amount; it depends on your budget and how close you are.</li></ul><p>Helping with the food as well? See our <a href=\"/blog/wedding-charcuterie-grazing-table/\">wedding grazing table guide</a> and the <a href=\"/boards/wedding-shower-charcuterie-board/\">wedding shower board</a>.</p><p class=\"gf-fine\">Source: <a href=\"https://emilypost.com/advice/choosing-a-wedding-gift\" target=\"_blank\" rel=\"noopener\">Emily Post Institute, Choosing a Wedding Gift</a>.</p>"
    },
    faq: [
      ["Is a charcuterie board a good wedding gift?", "Yes, if it isn't already on their registry or bought. Choose a hardwood or marble board that's about 16 inches or longer, and add knives or a food club so it feels complete."],
      ["Do I have to buy from the registry?", "No. The Emily Post Institute calls a registry a convenience for guests, not a requirement. It's still worth a look, because it tells you the couple's style and what they already have."],
      ["How long do I have to send a wedding gift?", "Aim for before the wedding. The Emily Post Institute says three months after it is the outer limit."],
      ["What should I engrave on a cheese board?", "A shared initial, a last name or the wedding date all work. Confirm the spelling and whether both names are staying the same, because engraved boards often can't be returned."]
    ],
    related: [["Gifts for couples", "/gifts/couples/"], ["Personalized charcuterie boards", "/gifts/personalized-boards/"], ["Housewarming gifts", "/gifts/housewarming/"], ["Charcuterie gifts under $100", "/gifts/under-100/"]]
  },
  {
    slug: "thank-you",
    card: "Thank-you food gifts",
    cardLine: "13 thank-you gifts, $4 and up",
    image: "/images/charcuterie-gift-box-25.jpg",
    seoTitle: "Thank-You Food Gifts: 13 Ideas for Every Budget",
    h1: "Thank-you food gifts: 13 ideas, from an $8 jar to a full board",
    kicker: "Gift guide · Thank-yous",
    description: "13 thank-you food gifts for neighbors, nurses, mail carriers and friends: jars under $15, boxes that need no fridge and boards for a team, plus gift limits.",
    quick: "",
    intro: "A thank-you gift should be easy to accept. That means small, no fridge needed and nothing they have to repay. One good jar with a handwritten note does it for a neighbor or a pet sitter; save the big box for a whole team or a huge favor.",
    method: METHOD(checked),
    picks: [
      { group: "Under $15, with a note", item: "figSpread", best: "Best overall", why: "Our top-ranked fig jam, $8 to $12. It keeps in the cupboard until opened and goes with whatever cheese they already have." },
      { group: "Under $15, with a note", item: "hotHoney", best: "Best for a cook" },
      { group: "Under $15, with a note", item: "marcona", best: "Best savory pick" },
      { group: "Under $15, with a note", item: "markers", best: "Best that isn't food", why: "Slate flags to label each cheese, $8 to $12. Handy when you don't know what they can eat." },
      { group: "$10 to $30", item: "chocolate", best: "Best for sharing at work" },
      { group: "$10 to $30", item: "honeycomb", best: "Best small luxury" },
      { group: "$10 to $30", item: "swissColony", best: "Best ready-made box", why: "Beef summer sausage, Vermont sharp cheddar, crackers and mustard in one shelf-stable box, about $22. Nothing to refrigerate, so it can sit on a porch or a desk." },
      { group: "$10 to $30", item: "ctft", best: "Best to keep" },
      { group: "For a team or a big favor", item: "harryDavid", best: "Best for a break room", why: "About 5.5 lb of sausage, salami, cheese and crackers for $100 to $120, enough to leave out for a whole shift." },
      { group: "For a team or a big favor", item: "boarderie", best: "Best with no work", why: "Arrives arranged on its own board, so nobody on a busy ward or in an office has to slice anything. $129 to $139." },
      { group: "Nothing to ship", item: "murraysCard", best: "Best for someone far away" },
      { group: "Nothing to ship", item: "wineGuide", best: "Best tucked in a bottle bag", why: "Our printable chart of which cheeses go with which wines, $4. Print it and slip it in with a bottle." },
      { group: "Books", book: "world", best: "Best for a frequent host", why: "Sixteen boards from around the world, for the friend who always has people over." }
    ],
    extra: {
      title: "Some people can't accept much",
      body: "<ul><li><strong>Mail carriers:</strong> USPS lets employees accept a non-cash gift worth $20 or less per occasion, up to $50 a year from one person. No cash, and no gift cards that work like cash.</li><li><strong>Nurses, teachers and government staff:</strong> many workplaces and districts have their own limit. Ask, or give something the whole team can share.</li><li><strong>Anyone you don't know well:</strong> skip nuts, pork and alcohol, or pick something that isn't food.</li></ul><p><strong>What to write:</strong> name the thing they did and what it changed. \"Thank you for feeding the cat all week. We didn't worry once\" beats \"Thanks for everything.\"</p><p>On a small budget? <a href=\"/blog/homemade-food-gifts/\">Homemade gifts</a> cost a few dollars a jar.</p><p class=\"gf-fine\">Source: <a href=\"https://news.usps.com/2021/11/26/holiday-ethics-2/\" target=\"_blank\" rel=\"noopener\">USPS employee gift rules</a>.</p>"
    },
    faq: [
      ["What is a good food gift to say thank you?", "A jar of fig spread, hot honey or a small bag of Marcona almonds with a handwritten note, for about $8 to $15. They keep in the cupboard, so there's no pressure to eat them right away."],
      ["What can I give my mail carrier?", "A non-cash gift worth $20 or less, such as a jar, a box of chocolate or something homemade. USPS employees can't accept cash or cards that work like cash."],
      ["What's a good thank-you gift for a group of nurses?", "Something that can be shared and needs no prep, such as an arranged board or a box of sausage, cheese and crackers. Ask the front desk about gift rules and allergies first."],
      ["How much should I spend on a thank-you gift?", "$10 to $25 is plenty for most favors. A larger gift can make the other person feel they owe you something."]
    ],
    related: [["Hostess gifts", "/gifts/hostess-gifts/"], ["Teacher and coworker gifts", "/gifts/teacher-coworker/"], ["Client gifts", "/gifts/client-gifts/"], ["Charcuterie gifts under $25", "/gifts/under-25/"]]
  },
  {
    slug: "mothers-day",
    card: "Mother's Day charcuterie gifts",
    cardLine: "15 gifts for a mom who loves cheese",
    image: "/images/mothers-day.webp",
    seoTitle: "Mother's Day Charcuterie Gifts: 15 Ideas She'll Use",
    h1: "Mother's Day charcuterie gifts: 15 ideas she'll actually use",
    kicker: "Gift guide · Mother's Day",
    description: "15 Mother's Day gifts for a mom who loves cheese: honeycomb, a glass cheese dome, a family recipe board and cheese clubs, with order dates for May 9, 2027.",
    quick: "",
    intro: "The best Mother's Day gift for a cheese lover comes with a day off. Give her something good to eat or serve from, then make the board yourself so she isn't hosting her own party. Mother's Day 2027 is Sunday, May 9.",
    method: METHOD(checked),
    picks: [
      { group: "Under $30", item: "honeycomb", best: "Best overall", why: "The prettiest thing on any board, and something most people never buy for themselves. $10 to $20, and it goes with blue cheese and aged cheddar." },
      { group: "Under $30", item: "chocolate", best: "Best sweet" },
      { group: "Under $30", item: "glasses", best: "Best for her evening glass" },
      { group: "Under $30", item: "dome", best: "Best for her counter" },
      { group: "Under $30", item: "kit", best: "Best to do together", why: "Fresh mozzarella in about an hour from a gallon of milk. The gift is the afternoon; the cheese is lunch." },
      { group: "Keepsakes", item: "ugRecipe", best: "Most meaningful", why: "Her mother's recipe, or her own, engraved in the original handwriting, about $100. Scan the card early: engraving takes time." },
      { group: "Keepsakes", item: "mgOak", best: "Best board and decanter" },
      { group: "Keepsakes", item: "engraved", best: "Best engraved board" },
      { group: "Keepsakes", item: "laguiole", best: "Best knives" },
      { group: "Delivered to her door", item: "murraysClub", best: "Best gift that keeps coming" },
      { group: "Delivered to her door", item: "gourmetClub", best: "Best-value club" },
      { group: "Delivered to her door", item: "boarderie", best: "Best if you live far away", why: "A finished board, arranged and shipped overnight, so she can open the box and eat. $129 to $139. Perishable, so pick a day she's home." },
      { group: "Delivered to her door", item: "murraysCard", best: "Best if you're late" },
      { group: "Books", book: "main", best: "Best book for a host", why: "Fifty complete boards with the shopping list and amounts for each, from a weeknight plate to a party for 30." },
      { group: "Books", book: "two", best: "Best for empty nesters", why: "Twenty-five boards sized for two people, so nothing goes to waste." }
    ],
    extra: {
      title: "Make her the board too",
      body: "<p>A brunch board is easy to do well: a soft cheese, prosciutto or smoked salmon, berries, something sweet and good bread. Our <a href=\"/holidays/mothers-day/\">Mother's Day board ideas</a> have a brunch board, a garden party board and breakfast in bed, with amounts.</p><p><strong>When to order for May 9:</strong> engraved boards by about April 23, knives and serveware by about May 1, and perishable boxes for delivery on Thursday or Friday, May 6 or 7.</p><p>Is she pregnant? Skip soft cheese and cured meat unless they'll be heated, and see our <a href=\"/blog/pregnancy-safe-charcuterie-board/\">pregnancy-safe board</a>.</p>"
    },
    faq: [
      ["What do you get a mom who loves charcuterie?", "Something she wouldn't buy herself: a boxed honeycomb for under $20, a glass cheese dome for under $30, or a board engraved with a family recipe for about $100."],
      ["When is Mother's Day 2027?", "Sunday, May 9, 2027 in the United States."],
      ["What's a good last-minute Mother's Day gift?", "A cheese club, a digital gift card from a cheese shop or an ebook. None of them ship, so you can print the details and put them in a card."],
      ["Is a charcuterie board a good Mother's Day gift?", "Yes. Give her the board already filled, so the first time she uses it she doesn't have to do anything."]
    ],
    related: [["Charcuterie gifts for her", "/gifts/for-her/"], ["Gifts for in-laws and parents", "/gifts/in-laws/"], ["Personalized charcuterie boards", "/gifts/personalized-boards/"], ["Charcuterie gifts under $50", "/gifts/under-50/"]]
  },
  {
    slug: "fathers-day",
    card: "Father's Day charcuterie gifts",
    cardLine: "15 gifts for a dad who snacks",
    image: "/images/gifts-for-him.jpg",
    seoTitle: "Father's Day Charcuterie Gifts: 15 He'll Eat or Use",
    h1: "Father's Day charcuterie gifts: 15 ideas, from a whole salami to a club",
    kicker: "Gift guide · Father's Day",
    description: "15 Father's Day gifts for a dad who loves salami and cheese: whole salamis, a Wüsthof plane, whisky glasses, meat boxes and clubs, for June 20, 2027.",
    quick: "",
    intro: "Dads who say they don't want anything usually want a snack. A whole salami and a good knife is a gift he'll open before lunch. Here are 15 at every price. Father's Day 2027 is Sunday, June 20, and it can be hot, so there's a note below on what not to mail.",
    method: METHOD(checked),
    picks: [
      { group: "Under $30", item: "salami", best: "Best overall", why: "A whole dry salami for $12 to $16. Unopened, it keeps about 6 weeks in the pantry (USDA), and slicing it himself is half the fun." },
      { group: "Under $30", item: "mustard", best: "Best to go with it" },
      { group: "Under $30", item: "plane", best: "Best small tool" },
      { group: "Under $30", item: "glencairn", best: "Best for a whisky drinker" },
      { group: "Under $30", item: "ctft", best: "Best board and knives in one" },
      { group: "Tools he'll keep", item: "wusthofPlane", best: "Best tool" },
      { group: "Tools he'll keep", item: "boska", best: "Best knife set" },
      { group: "Meat and cheese boxes", item: "manCave", best: "Best for a big appetite" },
      { group: "Meat and cheese boxes", item: "harryDavid", best: "Best classic box" },
      { group: "Clubs", item: "opSalami", best: "Best salami club" },
      { group: "Clubs", item: "zingBacon", best: "Best for a breakfast cook" },
      { group: "Clubs", item: "igourmetClub", best: "Best cured meat subscription" },
      { group: "Books", other: "ruhlman", best: "Best for a dad with a project", why: "The classic on making your own bacon, sausage and cured meat. For the dad with a smoker and a free weekend." },
      { group: "Books", book: "impossible", best: "Best for a show-off" },
      { group: "Books", book: "main", best: "Best for a beginner", why: "Fifty complete boards with the shopping list and amounts for each, so his first one works." }
    ],
    extra: {
      title: "Sending food in June",
      body: "<ul><li><strong>Safe to mail without ice:</strong> whole, unopened dry salami that doesn't say \"Keep Refrigerated\", crackers, mustard, nuts and tools.</li><li><strong>Don't mail in the heat:</strong> chocolate, soft cheese and sliced meat. If a brand ships them cold, pick a delivery day when he's home.</li><li><strong>When to order for June 20:</strong> engraved gifts by about June 4, tools by about June 12, and perishable boxes for delivery on Thursday or Friday, June 17 or 18.</li></ul><p>More on what survives the mail: <a href=\"/gifts/ship-well/\">gifts that ship well</a>. Making him a board? Start with the <a href=\"/boards/meat-lovers-charcuterie-board/\">meat lover's board</a>.</p>"
    },
    faq: [
      ["What do you get a dad who loves charcuterie?", "A whole dry salami with a jar of whole-grain mustard is about $16 to $25 together. For a bigger gift, a Wüsthof cheese plane, a cheese knife set or six months of salami."],
      ["When is Father's Day 2027?", "Sunday, June 20, 2027 in the United States."],
      ["Can you mail salami in summer?", "A whole, unopened dry salami that's sold unrefrigerated is fine. If the label says to keep it refrigerated, it needs a cold pack and fast shipping."],
      ["What's a good last-minute Father's Day gift?", "A salami, bacon or cheese club. You can print the confirmation today, and the first box arrives later."]
    ],
    related: [["Charcuterie gifts for men", "/gifts/for-him/"], ["Gifts that ship well", "/gifts/ship-well/"], ["Club gifts", "/gifts/subscription-gifts/"], ["Charcuterie gifts under $50", "/gifts/under-50/"]]
  },
  {
    slug: "sympathy",
    card: "Sympathy food gifts",
    cardLine: "Food to send a grieving family",
    image: "/images/charcuterie-gift-box-50.jpg",
    seoTitle: "Sympathy Food Gifts: What to Send a Grieving Family",
    h1: "Sympathy food gifts: what to send a grieving family",
    kicker: "Gift guide · Sympathy",
    description: "Food to send after a death: ready-to-eat boards, boxes that need no fridge and cards for later, plus kosher and shiva customs, timing and what to write.",
    quick: "",
    quiet: true,
    intro: "People often forget to eat after a death, and the house fills with visitors who need feeding. Send food that's ready to eat, asks nothing of them and doesn't need a thank-you note. If you can, ask someone close to the family what they eat and what they already have.",
    method: `Prices are typical ranges, checked ${checked}. We have no paid relationship with any brand below. Links to Amazon are affiliate links.`,
    picks: [
      { group: "Ready to eat, for a full house", item: "boarderie", best: "Easiest for the family", why: "Meat, cheese and crackers already arranged on a board, shipped overnight. Nobody has to slice or plate anything. $129 to $139." },
      { group: "Ready to eat, for a full house", item: "harryDavid", best: "Best for many visitors", why: "About 5.5 lb of sausage, salami, cheese and crackers for $100 to $120, for a house with people coming and going." },
      { group: "Ready to eat, for a full house", item: "diBrunoAbb", best: "Best mixed box" },
      { group: "Keeps until they want it", item: "swissColony", best: "Best that needs no fridge", why: "Sausage, cheddar, crackers and mustard in a shelf-stable box, about $22. Fridges are often full that first week, so this can wait in a cupboard." },
      { group: "Keeps until they want it", item: "marcona", best: "Best to leave on a counter", why: "Something to pick at when a meal is too much, $8 to $12." },
      { group: "Keeps until they want it", item: "chocolate", best: "Best small gesture", why: "Dark chocolate, $14 to $18, with a card. Small enough that nobody feels they owe you a reply." },
      { group: "For the quiet weeks after", item: "murraysCard", best: "Best from far away", why: "Emailed, $50 to $450, to use whenever they feel like it. Say in the note that there's no rush.", skip: "they don't use email much, or would rather have something on the table now." },
      { group: "For the quiet weeks after", item: "gourmetClub", best: "Best a month later", why: "The visitors and the casseroles stop after a week or two. A box that comes a month later says you haven't forgotten. From $45.95 a month." }
    ],
    extra: {
      title: "Customs, timing and what to write",
      body: "<ul><li><strong>Jewish families sitting shiva:</strong> bring or send food, not flowers. If the family keeps kosher, everything has to be from a kosher source, and meat and cheese are never served together, so a mixed charcuterie box is the wrong gift. Choose a kosher dairy, fish or baked-goods platter, and make sure it arrives during the seven days.</li><li><strong>Muslim families:</strong> no pork or alcohol, and meat should be halal.</li><li><strong>Hindu families:</strong> many eat only vegetarian food during mourning. Fruit is a safe choice, but ask first.</li><li><strong>Not sure?</strong> Send a card and ask a relative or the family's place of worship.</li></ul><p><strong>When to send it:</strong> the first few days for ready-to-eat food, or three to six weeks later, when most people have stopped calling. Perishable boxes need someone home to put them in the fridge.</p><p><strong>What to write:</strong> say their name and something you remember. \"I keep thinking about how David laughed at his own jokes. Please don't worry about writing back.\" Avoid \"at least\" and \"everything happens for a reason.\"</p><p class=\"gf-fine\">Sources: <a href=\"https://dignitymemorial.com/grief-and-sympathy/showing-support/shiva-gifts\" target=\"_blank\" rel=\"noopener\">Dignity Memorial on shiva gifts</a>, <a href=\"https://forward.com/life/439448/what-to-bring-to-a-shiva-call\" target=\"_blank\" rel=\"noopener\">The Forward on what to bring to a shiva call</a>.</p>"
    },
    faq: [
      ["Is a charcuterie board appropriate for a sympathy gift?", "Yes, when the family eats meat and cheese and has visitors to feed. Choose one that arrives ready to eat. Don't send one to a kosher home, because it mixes meat and dairy."],
      ["What food should you send to a grieving family?", "Food that's ready to eat, easy to share and simple to store. A box that needs no fridge is a good choice, because the fridge is often full."],
      ["When should you send a sympathy food gift?", "In the first few days for ready-to-eat food. If you missed that, send something three to six weeks later; it's often when it means the most."],
      ["What do you write with a sympathy food gift?", "Keep it short. Use the name of the person who died, share one memory, and say they don't need to reply."]
    ],
    related: [["Get-well food gifts", "/gifts/get-well/"], ["Gifts that ship well", "/gifts/ship-well/"], ["Ranked meat and cheese gift boxes", "/blog/best-charcuterie-gift-boxes/"]]
  },
  {
    slug: "get-well",
    card: "Get-well food gifts",
    cardLine: "What to send, and what to check first",
    image: "/images/best-honeycomb.jpg",
    seoTitle: "Get-Well Food Gifts: 9 Ideas and What Not to Send",
    h1: "Get-well food gifts: 9 ideas, and what not to send",
    kicker: "Gift guide · Get well",
    description: "9 get-well gifts for food lovers, plus what to check first: when cured meat and soft cheese are a risk, and which medicines clash with aged cheese.",
    quick: "",
    intro: "Ask before you send food. Cured meat and soft cheese are a real risk for some patients, and hospitals have their own rules. When you can't ask, give something shelf-stable and simple, or a gift for when they're better. That's how we picked these nine.",
    method: METHOD(checked),
    picks: [
      { group: "Small and shelf-stable", item: "chocolate", best: "Best overall", why: "Dark chocolate, $14 to $18. No fridge, no knife, and it can be eaten one square at a time." },
      { group: "Small and shelf-stable", item: "figSpread", best: "Best for toast", why: "Sweet, soft and easy on toast or plain crackers when a whole meal is too much. $8 to $12.", skip: "they have to limit sugar. It needs the fridge once it's opened." },
      { group: "Small and shelf-stable", item: "cheeseCrisps", best: "Best savory snack", why: "Baked cheese, nothing else to prepare. A light, salty snack that keeps in the cupboard, $10 to $14.", skip: "they can't have dairy, they're on a low-salt diet or chewing hurts." },
      { group: "Small and shelf-stable", item: "marcona", best: "Best for visitors to share", skip: "there's a nut allergy, a sore throat or recent dental work." },
      { group: "Something to do", other: "mullen", best: "Best to look through in bed", why: "A colorful book of cheese plates to browse and plan with, $14 to $20. No appetite needed." },
      { group: "Something to do", item: "kit", best: "Best for a long recovery at home", why: "Once they're up and about but still stuck indoors: fresh mozzarella in about an hour. $25 to $32.", skip: "they can't stand for an hour or lift a full pot of hot milk." },
      { group: "For when they're better", item: "murraysCard", best: "Best if you can't ask first", why: "Emailed, $50 to $450. They choose the food and the day, so nothing clashes with a diet or a medicine." },
      { group: "For when they're better", item: "gourmetClub", best: "Best to look forward to", why: "Set the first box for a month out, once they're eating normally. From $45.95 a month." },
      { group: "For when they're better", book: "main", best: "Best book", why: "Fifty complete boards to choose from. Write \"pick one, I'll make it when you're home\" inside the cover." }
    ],
    extra: {
      title: "Check these before you send food",
      body: "<table><thead><tr><th>If they...</th><th>Don't send</th><th>Safer choice</th></tr></thead><tbody><tr><td>have a weakened immune system, such as during cancer treatment or after a transplant</td><td>Salami, prosciutto and other unheated cured or deli meat; soft cheese such as brie, camembert and blue</td><td>Sealed shelf-stable food their care team has approved</td></tr><tr><td>take an MAOI antidepressant</td><td>Aged cheese, salami, pepperoni and other cured meat</td><td>Ask; their doctor will have given them a food list</td></tr><tr><td>are pregnant</td><td>Unheated cured meat and cheese made from raw milk</td><td>Our <a href=\"/blog/pregnancy-safe-charcuterie-board/\">pregnancy-safe board</a></td></tr><tr><td>are on a low-salt diet</td><td>Cured meat, olives, aged cheese, salted nuts</td><td>Fruit, chocolate or jam</td></tr><tr><td>are in the hospital</td><td>Anything that needs a fridge or a knife</td><td>Call the ward first, or wait until they're home</td></tr></tbody></table><p>This is general information, not medical advice. If you aren't sure, ask them or the person looking after them.</p><p class=\"gf-fine\">Sources: <a href=\"https://www.cdc.gov/foodsafety/communication/weakened-immune-systems.html\" target=\"_blank\" rel=\"noopener\">CDC on safer food for weakened immune systems</a>, <a href=\"https://cancer.org/treatment/survivorship-during-and-after-treatment/staying-active/nutrition/weak-immune-system.html\" target=\"_blank\" rel=\"noopener\">American Cancer Society</a>, <a href=\"https://www.mayoclinic.org/diseases-conditions/depression/expert-answers/maois/faq-20058035\" target=\"_blank\" rel=\"noopener\">Mayo Clinic on MAOIs and diet</a>.</p>"
    },
    faq: [
      ["Is a charcuterie box a good get-well gift?", "For a broken leg, yes. For someone having cancer treatment, on immune-suppressing medicine or pregnant, no: unheated cured meat and soft cheese can carry Listeria. Ask first."],
      ["What food can you send someone in the hospital?", "Call the ward before sending any. Sealed snacks that need no fridge are the most likely to be allowed, and a gift for when they get home avoids the question."],
      ["What food is safe for someone having chemotherapy?", "Their care team decides that. In general, the CDC lists unheated deli meat, dry sausage and soft cheese made from raw milk as riskier choices, and the American Cancer Society says to avoid mold-ripened and blue cheese."],
      ["Which medicines don't mix with aged cheese?", "MAOI antidepressants such as phenelzine and tranylcypromine. Aged cheese and cured meat are high in tyramine, which can cause a dangerous rise in blood pressure for people who take them."]
    ],
    related: [["Sympathy food gifts", "/gifts/sympathy/"], ["Thank-you food gifts", "/gifts/thank-you/"], ["Gifts that ship well", "/gifts/ship-well/"], ["Charcuterie gifts under $25", "/gifts/under-25/"]]
  }
];

// Read as "Skip it if ...". One honest line per gift.
export const SKIP_IF = {
  item: {
    knives3: "they already own cheese knives. Step up to the Boska or Laguiole set instead.",
    boska: "they mostly serve soft cheese. A simple spreader does that job.",
    plane: "they mostly eat soft or crumbly cheese. A plane only works on firm and semi-firm blocks.",
    figSpread: "they don't like sweet with salty, or you need one gift that looks big.",
    hotHoney: "they don't like heat. Like all honey, it isn't for babies under 1.",
    honeycomb: "chewing the wax would put them off. Like all honey, it isn't for babies under 1.",
    marcona: "anyone in the house has a nut allergy.",
    mustard: "they have a mustard allergy, or it's the whole gift. It works best next to a salami.",
    markers: "they put out one or two cheeses at a time and guests can see what they are.",
    picks: "you want something they'll keep. These get used once.",
    ramekins: "their kitchen is short on cupboard space or they already own small bowls.",
    storage: "they finish a wedge in a day or two, or don't buy cheese by the piece.",
    acacia: "they put everything in the dishwasher. Wood has to be washed by hand.",
    slate: "they'll cut on it. Slate is for serving; it dulls knives.",
    dome: "counter space is tight, or they want to store cheese in it. It covers a wedge for an afternoon, not a week.",
    club: "they travel a lot. A box of cheese needs someone home to refrigerate it.",
    kit: "they want something instant, or can't get milk that isn't ultra-pasteurized. That kind won't stretch.",
    veganCheese: "it has to travel or sit under a tree. It needs a fridge.",
    olives: "they don't like briny food, or you're mailing it alone. The jar is glass and heavy.",
    chocolate: "they have a nut or milk allergy (check the label), or it's going in the mail in summer.",
    cheeseCrisps: "they can't have dairy.",
    porkRinds: "they don't eat pork.",
    salami: "they don't eat pork, or they're pregnant. Dry salami should be heated first in pregnancy.",
    aerator: "they mostly drink white wine, bubbles or old reds.",
    glasses: "they don't drink, or already have a set they love.",
    honeyDipper: "their honey comes in a squeeze bottle.",
    coasters: "they have glass or polished furniture. Slate edges can scratch, so check for backing.",
    wineGuide: "they want something to unwrap. It's a download you print.",
    styling: "they want something to unwrap. It's a download you print.",
    wusthofPlane: "they only slice cheese now and then. A $10 plane is fine for that.",
    laguiole: "they already own good cheese knives, or would save these for best and never use them.",
    glencairn: "they don't drink, or like whisky long with ice. These are small tasting glasses.",
    giftBox: "they're vegetarian, or nobody will be home to unpack it.",
    ctft: "they already own a board and knives, or feed big groups.",
    engraved: "you aren't sure of the spelling or initials, or you need it this week.",
    harryDavid: "they're vegetarian, don't eat pork or have to watch salt.",
    boarderie: "you don't know which day they'll be home. It's fresh food that needs a fridge on arrival.",
    advent: "it would arrive after December 1.",
    cheesePack: "they want something to unwrap. It's a download you print.",
    cardDeck: "they don't have a printer and you can't print it for them.",
    softGuide: "they mostly buy hard cheese.",
    diyAdvent: "you're short on time. Someone has to buy, cut and wrap 12 to 24 cheeses.",
    igtFood: "they don't drink, or live in a state it doesn't ship to.",
    igtMixed: "they only like red or only like white. Order the version that matches.",
    totalWineAdvent: "there's no store nearby, or they'd rather have one good bottle than 24 small ones.",
    wsjAdvent: "nobody 21 or older will be home to receive it.",
    murraysCard: "you want them to open something. Pair it with a jar or a small board.",
    vinebox: "they'd find 100ml pours too small. That's about two-thirds of a glass.",
    laithwaites: "nobody 21 or older will be home to sign for it.",
    mgSleigh: "they want a board for all year. This one is for December.",
    mgOak: "they don't drink wine. Half the gift is a decanter.",
    ugRecipe: "you can't get a clear copy of the handwriting, or you need it this week.",
    ugMap: "the address might be a sore point, or you need it this week.",
    ugSwivel: "they need room for a crowd. It's a compact board.",
    ugMonogram: "they want an everyday board. The carved well only suits crackers.",
    swissColony: "they'd rather have one excellent cheese. This is a snack box, not a cheese-shop box.",
    manCave: "it's for one or two people. There are 5 lb of sausage and cheese in it.",
    diBrunoAbb: "they have a nut allergy or don't eat pork.",
    murraysClub: "they're away often or don't like strong cheese.",
    gourmetClub: "they want to choose their own cheese.",
    zingCheese: "you'd rather pay month by month.",
    opSalami: "they don't eat pork, or go through a salami in a day. It's one a month.",
    opCharcClub: "it's for one person. It's a lot of meat every month.",
    formaggioClub: "they don't eat pork, or want cheese in the box.",
    igourmetClub: "they don't eat pork, or want cheese in the box.",
    zingBacon: "they don't cook breakfast or don't eat pork.",
    zingExplorer: "they like to know what's coming. Every month is a surprise.",
    diBrunoBig: "they'd rather pick their own board, or don't host every month."
  },
  other: {
    mullen: "they want exact amounts and shopping lists. It's about how a board looks.",
    balslev: "they already host often. It covers the basics.",
    ruhlman: "they just want to serve a board. This is about curing meat, which takes time and care."
  },
  book: {
    main: "they only need one or two board ideas. Our site has those for free.",
    world: "they like to stick with what they know. Some boards need a trip to a specialty store.",
    guide: "they want recipes or finished boards. This is a reference book.",
    plant: "they'd miss the meat and cheese. Every board is plant-based.",
    keto: "they aren't eating low-carb. There's no bread or crackers in it.",
    impossible: "they want a quick board. These are shaped showpieces that take time.",
    budget: "they like to splurge. These boards are built around a price limit.",
    two: "they feed a crowd. Every board is sized for two."
  }
};
