(() => {
  "use strict";

  const TOTAL_ROUNDS = 12;
  const MAX_PLAYERS = 6;
  const STAT_NAMES = {
    happiness: ["Joie", "😊"],
    energy: ["Énergie", "⚡"],
    knowledge: ["Savoir", "📚"],
    wealth: ["Fortune", "🪙"],
    bonds: ["Liens", "💛"]
  };
  const EVENTS = [
    { title: "Le premier grand saut", text: "À 18 ans, une bourse t'ouvre une porte loin de chez toi. Tes amis te promettent de ne pas t'oublier.", options: [
      { label: "Partir étudier à l'étranger", effects: { knowledge: 13, happiness: 7, bonds: -7, wealth: -5 }, result: "Tu découvres le monde et reviens avec des histoires plein la tête." },
      { label: "Rester près des tiens", effects: { bonds: 12, happiness: 7, wealth: 4, knowledge: -3 }, result: "Ton port d'attache devient une force que tu n'avais pas prévue." },
      { label: "Tout plaquer et monter un groupe", effects: { happiness: 15, energy: -8, wealth: -9, bonds: 5 }, result: "Les répétitions finissent tard, mais tu n'as jamais autant vibré." }
    ]},
    { title: "Un drôle de coloc", text: "Une petite annonce promet un loyer ridicule. L'appartement a aussi un perroquet qui récite les prévisions météo.", options: [
      { label: "Dire oui, évidemment", effects: { happiness: 9, wealth: 8, energy: -5, bonds: 7 }, result: "Le perroquet devient ton coloc préféré (et le plus ponctuel)." },
      { label: "Négocier un loyer encore plus bas", effects: { wealth: 14, happiness: 3, bonds: -2 }, result: "Le propriétaire accepte. Tu ignores pourquoi il avait l'air si soulagé." },
      { label: "Chercher un endroit plus calme", effects: { energy: 7, happiness: -3, wealth: -4 }, result: "Silence absolu. Un peu trop absolu, peut-être." }
    ]},
    { title: "Le chien sans maître", text: "Un chien trempé t'attend sous l'abribus. Il porte un collier avec ton prénom.", options: [
      { label: "L'adopter sur-le-champ", effects: { happiness: 13, bonds: 13, wealth: -7, energy: -5 }, result: "Vous vous choisissez mutuellement. Le collier reste un mystère." },
      { label: "L'emmener au refuge", effects: { bonds: 6, happiness: 4, energy: -2 }, result: "Tu trouves le refuge idéal. Il te suit jusqu'à l'entrée et te fait un clin d'œil." },
      { label: "Chercher son humain dans le quartier", effects: { bonds: 10, knowledge: 3, energy: -4 }, result: "Un voisin le reconnaît : c'est le chien du maire, porté disparu depuis trois jours." }
    ]},
    { title: "L'idée à trois heures du matin", text: "Et si tu fabriquais des parapluies pour chats ? L'idée semble géniale au milieu de la nuit.", options: [
      { label: "Lancer la boutique en ligne", effects: { wealth: 12, knowledge: 7, energy: -7, happiness: 4 }, result: "Trois commandes le premier jour. L'une vient de quelqu'un qui a un lézard." },
      { label: "Dessiner quelques prototypes", effects: { knowledge: 9, happiness: 6, wealth: -2 }, result: "Ton carnet est superbe. Les chats de ton immeuble sont mitigés." },
      { label: "Te rendormir et garder l'idée", effects: { energy: 10, happiness: 2 }, result: "Le lendemain, l'idée te semble moins urgente. Un peu moins." }
    ]},
    { title: "Le dîner qui dérape", text: "Toute la famille est réunie. Quelqu'un annonce qu'il a rejoint un cirque itinérant spécialisé en jonglage de pastèques.", options: [
      { label: "L'encourager et demander une démo", effects: { happiness: 9, bonds: 12, energy: -3 }, result: "Une pastèque explose sur le lustre. Le dessert est servi." },
      { label: "Proposer un plan de carrière plus stable", effects: { knowledge: 5, wealth: 3, bonds: -5 }, result: "On te demande si tu as toujours été aussi drôle. Le ton n'est pas clair." },
      { label: "Te porter volontaire comme assistant·e", effects: { happiness: 11, bonds: 8, energy: -8 }, result: "Tu te retrouves avec trois pastèques et un nouveau surnom." }
    ]},
    { title: "La pluie de météorites", text: "Les nouvelles parlent d'une pluie de météorites visible ce soir. Le toit de l'immeuble est accessible par l'escalier de secours.", options: [
      { label: "Grimper avec une couverture et des snacks", effects: { happiness: 12, energy: -4, bonds: 6 }, result: "Le ciel s'allume. Quelqu'un apporte du chocolat chaud." },
      { label: "Organiser une soirée d'observation", effects: { bonds: 13, wealth: -3, happiness: 8 }, result: "Le toit ne suffit plus : tout l'immeuble vous rejoint." },
      { label: "Regarder le direct depuis ton canapé", effects: { energy: 6, happiness: 2, knowledge: 3 }, result: "La retransmission est nette. Le canapé aussi." }
    ]},
    { title: "La promotion surprise", text: "Ton patron te propose le poste de tes rêves. Il vient avec trois réunions par jour et une plante de bureau à sauver.", options: [
      { label: "Accepter et apprivoiser les réunions", effects: { wealth: 12, knowledge: 6, energy: -9, happiness: 2 }, result: "Tu découvres que la plante s'appelle Bernard. Vous vous en sortez tous les deux." },
      { label: "Demander une semaine de réflexion", effects: { knowledge: 5, happiness: 4, bonds: 3 }, result: "Prendre ton temps était la bonne décision. Bernard approuve." },
      { label: "Proposer une semaine de quatre jours", effects: { happiness: 10, energy: 7, wealth: 2 }, result: "Contre toute attente, l'idée fait son chemin." }
    ]},
    { title: "La trouvaille au marché", text: "Un vieux marchand te tend une boîte cabossée : « Elle ne s'ouvre que pour les gens chanceux. » Elle cliquette.", options: [
      { label: "L'acheter pour une pièce", effects: { happiness: 8, wealth: 7, knowledge: 4 }, result: "La boîte contient une note : « Bravo, tu as acheté une boîte. » Encadrée." },
      { label: "L'aider à tenir son stand", effects: { bonds: 10, happiness: 6, wealth: 2 }, result: "Il t'offre un objet minuscule dont l'utilité reste à découvrir." },
      { label: "Échanger une histoire contre la boîte", effects: { knowledge: 6, bonds: 8, happiness: 5 }, result: "Ton histoire le fait rire. Il garde la boîte, mais vous repartez amis." }
    ]},
    { title: "La panne de train", text: "Le train s'arrête en rase campagne. Une heure d'attente et un wagon rempli d'inconnus qui ne se parlent pas.", options: [
      { label: "Lancer un quiz improvisé", effects: { bonds: 12, happiness: 7, knowledge: 3 }, result: "Le wagon entier joue. Une petite fille gagne avec une question sur les fromages." },
      { label: "Profiter du calme pour lire", effects: { knowledge: 9, energy: 4 }, result: "Tu termines le livre que tu traînais depuis des mois." },
      { label: "Explorer la campagne avec un voisin", effects: { happiness: 8, energy: -3, bonds: 7 }, result: "Vous trouvez un champ de tournesols et ratez presque le train." }
    ]},
    { title: "La lettre de ton futur toi", text: "Une enveloppe arrive, datée de dans vingt ans. À l'intérieur : « N'oublie pas le mardi. » Aucun autre indice.", options: [
      { label: "Faire de chaque mardi une aventure", effects: { happiness: 11, bonds: 5, wealth: -3 }, result: "Le mardi devient ton jour préféré. La lettre, elle, reste mystérieuse." },
      { label: "Ranger la lettre dans un endroit sûr", effects: { knowledge: 5, energy: 4, happiness: 3 }, result: "Tu la relis de temps en temps, sans jamais percer le secret." },
      { label: "Demander à tes proches ce qu'ils en pensent", effects: { bonds: 10, knowledge: 4, happiness: 5 }, result: "Tout le monde a une théorie. Aucune ne tient debout." }
    ]},
    { title: "Une valise, trois billets", text: "Tu gagnes un concours : trois billets d'avion, destination au choix. Le départ est dans deux jours.", options: [
      { label: "Choisir une île dont tu ignores le nom", effects: { happiness: 12, wealth: -7, knowledge: 6 }, result: "L'île a deux rues, un volcan endormi et le meilleur pain du monde." },
      { label: "Inviter deux personnes qui te manquent", effects: { bonds: 15, happiness: 10, wealth: -5 }, result: "Vous vous promettez de refaire ça chaque année. Pour de vrai, cette fois." },
      { label: "Revendre un billet et financer le voyage", effects: { wealth: 9, knowledge: 4, happiness: 7 }, result: "Le voyage dure plus longtemps que prévu, dans le bon sens." }
    ]},
    { title: "Le concours de cuisine", text: "Le village organise son grand concours. Tu n'as jamais vraiment suivi une recette jusqu'au bout.", options: [
      { label: "Inventer un plat appelé « le hasard »", effects: { happiness: 10, knowledge: 4, wealth: 3 }, result: "Les juges ne savent pas quoi en penser. Ils en reprennent tous." },
      { label: "Appeler ta grand-mère pour sa recette secrète", effects: { bonds: 10, knowledge: 5, happiness: 7 }, result: "Elle te donne la recette et une heure de nouvelles. Tu gagnes le prix du public." },
      { label: "Faire équipe avec ton voisin", effects: { bonds: 8, energy: -4, wealth: 5 }, result: "Votre plat est bancal, votre duo beaucoup moins." }
    ]},
    { title: "Un talent caché", text: "Un soir, en cherchant tes clés, tu découvres que tu peux imiter le bruit exact d'une machine à laver.", options: [
      { label: "Monter un spectacle d'imitation", effects: { happiness: 9, bonds: 8, energy: -3 }, result: "La salle est perplexe, puis hilare. Le rappel est une essoreuse." },
      { label: "Garder ce talent pour les urgences", effects: { happiness: 5, knowledge: 3, energy: 3 }, result: "Tu sauves une soirée en faisant croire que le linge est fini." },
      { label: "Publier une vidéo", effects: { wealth: 8, happiness: 7, knowledge: 4 }, result: "La vidéo devient virale dans un groupe de réparateurs." }
    ]},
    { title: "La grande décision", text: "Tu peux prendre un nouveau départ : changer de ville, changer de cap, ou simplement changer les meubles de place.", options: [
      { label: "Tout recommencer ailleurs", effects: { knowledge: 8, happiness: 9, bonds: -6, wealth: -4 }, result: "La nouvelle ville te fait une place. Tu gardes les anciens amis dans ta poche." },
      { label: "Transformer ton quartier", effects: { bonds: 12, happiness: 7, wealth: -3 }, result: "Avec quelques voisins, tu changes plus de choses que tu ne pensais." },
      { label: "D'abord dormir dessus", effects: { energy: 8, knowledge: 3, happiness: 2 }, result: "Au matin, les meubles ont l'air très bien là où ils sont." }
    ]},
    { title: "Le message inattendu", text: "Quelqu'un que tu n'as pas vu depuis longtemps t'écrit : « Tu te souviens de notre projet ? » Tu ne t'en souviens pas.", options: [
      { label: "Répondre honnêtement et prendre un café", effects: { bonds: 11, happiness: 6, knowledge: 3 }, result: "Le projet était un cerf-volant géant. Vous le construisez enfin." },
      { label: "Chercher des indices dans tes vieux carnets", effects: { knowledge: 8, happiness: 4 }, result: "Tu retrouves un dessin de cerf-volant, avec des ailes beaucoup trop grandes." },
      { label: "Dire oui, sans poser de questions", effects: { happiness: 9, bonds: 7, energy: -4 }, result: "C'est comme ça que tu te retrouves à construire un cerf-volant géant." }
    ]},
    { title: "Le jardin communautaire", text: "Une parcelle oubliée derrière la bibliothèque pourrait devenir un jardin. Il faudrait convaincre le voisinage.", options: [
      { label: "Organiser la première journée de plantation", effects: { bonds: 12, energy: -5, happiness: 7 }, result: "Le premier radis est tordu. Tout le monde le prend en photo." },
      { label: "Préparer un plan et un budget", effects: { knowledge: 7, wealth: 4, bonds: 3 }, result: "Le dossier est si clair que la mairie fournit les outils." },
      { label: "Planter une graine en douce", effects: { happiness: 5, knowledge: 2, energy: 2 }, result: "Quelques semaines plus tard, une pousse apparaît. La rumeur aussi." }
    ]},
    { title: "La fête costumée", text: "Le thème est « quelque chose qu'on trouve dans une cuisine ». Tu as dix minutes pour te préparer.", options: [
      { label: "Te déguiser en cuillère en bois", effects: { happiness: 10, bonds: 7, energy: -2 }, result: "Tu remportes le prix du jury, qui est une vraie cuillère en bois." },
      { label: "Enfiler un torchon et improviser", effects: { happiness: 7, energy: 4, wealth: 2 }, result: "On t'identifie comme « la personne avec le torchon ». Victoire." },
      { label: "Aider à préparer le buffet", effects: { bonds: 9, happiness: 5, energy: -4 }, result: "Tu ne gagnes pas le concours, mais tu gagnes la recette des feuilletés." }
    ]},
    { title: "Une chance de transmettre", text: "Un jeune voisin veut apprendre ce que tu sais faire. Il ne sait pas encore quoi, exactement.", options: [
      { label: "Lui apprendre ton métier", effects: { knowledge: 8, bonds: 8, happiness: 6 }, result: "Tu réalises que tu aimes expliquer autant que faire." },
      { label: "Lui montrer comment écouter", effects: { bonds: 11, happiness: 8, knowledge: 3 }, result: "Votre première leçon consiste à écouter les oiseaux." },
      { label: "Créer un atelier ouvert à tous", effects: { bonds: 12, wealth: -3, knowledge: 6 }, result: "L'atelier déborde. Quelqu'un apporte des biscuits chaque semaine." }
    ]},
    { title: "La cabane au fond du jardin", text: "La cabane que tu construisais enfant existe encore. Quelqu'un y a laissé une boîte de crayons.", options: [
      { label: "La retaper pour en faire ton refuge", effects: { happiness: 9, energy: 4, wealth: -5 }, result: "Tu peins la porte en jaune. Les voisins l'appellent maintenant la petite maison." },
      { label: "Inviter les enfants du quartier à dessiner", effects: { bonds: 12, happiness: 8, energy: -3 }, result: "Les murs deviennent un musée de dragons, de chats et de soleils." },
      { label: "Retrouver qui a laissé les crayons", effects: { knowledge: 4, bonds: 7, happiness: 5 }, result: "C'est une ancienne amie, qui se souvient de la cabane aussi." }
    ]},
    { title: "La panne générale", text: "Plus d'électricité dans tout le quartier. Les téléphones s'éteignent. Quelqu'un sort une guitare.", options: [
      { label: "Lancer un dîner aux chandelles collectif", effects: { bonds: 14, happiness: 9, energy: -2 }, result: "Le repas est improvisé, immense et un peu trop salé." },
      { label: "Raconter des histoires à la lumière des bougies", effects: { happiness: 10, knowledge: 5, bonds: 6 }, result: "Un enfant prétend avoir vu une ombre près de la cave. Personne n'y croit." },
      { label: "Profiter du calme pour dormir tôt", effects: { energy: 12, happiness: 3 }, result: "Tu dors si bien que tu rates le retour de la lumière." }
    ]},
    { title: "Le carnet retrouvé", text: "Un carnet d'idées oublié tombe d'une étagère. La dernière page est une liste de choses que tu voulais essayer.", options: [
      { label: "Choisir la plus absurde et commencer", effects: { happiness: 12, energy: -3, knowledge: 5 }, result: "Le cours de trapèze pour débutants n'était pas si absurde." },
      { label: "Inviter un ami à en choisir une aussi", effects: { bonds: 11, happiness: 8, wealth: -2 }, result: "Vous choisissez toutes les deux la même : apprendre la poterie." },
      { label: "Garder la liste comme rappel", effects: { knowledge: 5, happiness: 4, energy: 4 }, result: "Tu ajoutes une nouvelle idée en bas de page." }
    ]},
    { title: "La surprise du voisin", text: "Ton voisin t'invite à une surprise. Il a besoin d'aide. La surprise est pour son chat, qui aura bientôt dix ans.", options: [
      { label: "Fabriquer un gâteau adapté aux chats", effects: { bonds: 9, happiness: 8, wealth: -2 }, result: "Le chat renifle le gâteau, puis s'assoit dessus. Tout le monde applaudit." },
      { label: "Créer une carte géante signée du quartier", effects: { bonds: 13, knowledge: 3, energy: -2 }, result: "La carte est plus grande que la porte. Le chat la préfère au gâteau." },
      { label: "Trouver le cadeau parfait", effects: { wealth: -4, happiness: 7, bonds: 7 }, result: "Un coussin neuf. Le chat dort dans l'emballage." }
    ]},
    { title: "Le vieux phare", text: "La petite ville cherche des bénévoles pour rouvrir son phare oublié. On raconte qu'il y a encore la vieille cloche.", options: [
      { label: "Partir explorer dès l'aube", effects: { energy: -5, knowledge: 8, happiness: 7 }, result: "La cloche fonctionne encore. Son écho réveille des souvenirs chez chacun." },
      { label: "Rassembler les habitants pour le restaurer", effects: { bonds: 14, energy: -4, wealth: -2 }, result: "Un mois plus tard, le phare éclaire de nouveau les bateaux." },
      { label: "Écrire l'histoire du phare", effects: { knowledge: 10, happiness: 5, wealth: 3 }, result: "Un éditeur local veut publier ton récit. Tu retournes au phare pour vérifier un détail." }
    ]},
    { title: "Une nouvelle tradition", text: "Tu te rends compte qu'il y a longtemps que tes amis ne se sont pas tous retrouvés au même endroit.", options: [
      { label: "Créer une soirée annuelle sans excuse", effects: { bonds: 14, happiness: 9, wealth: -3 }, result: "La première soirée se termine au lever du soleil. Personne ne veut partir." },
      { label: "Envoyer une lettre à chacun", effects: { bonds: 10, happiness: 6, knowledge: 3 }, result: "Les réponses arrivent avec du retard, des photos et beaucoup de tendresse." },
      { label: "Partir leur rendre visite un par un", effects: { bonds: 12, energy: -7, wealth: -6 }, result: "Tu fais le tour de ta vie en quelques semaines, un canapé après l'autre." }
    ]},
    { title: "Le dernier grand projet", text: "Une idée te trotte dans la tête depuis des années : construire quelque chose que tout le monde pourra utiliser.", options: [
      { label: "Construire une bibliothèque de rue", effects: { bonds: 10, knowledge: 11, energy: -4 }, result: "Les livres changent de mains chaque semaine. Le premier est ton préféré." },
      { label: "Ouvrir un café associatif", effects: { happiness: 11, bonds: 10, wealth: -8 }, result: "Le café n'est pas rentable, mais il ne désemplit jamais." },
      { label: "Créer une bourse pour les jeunes", effects: { wealth: -6, knowledge: 7, bonds: 8 }, result: "Une lettre de remerciement arrive : quelqu'un vient de trouver sa voie." }
    ]},
    { title: "La journée parfaite", text: "Rien n'est prévu aujourd'hui. Le soleil brille, ton agenda est vide, et le monde peut attendre.", options: [
      { label: "Retrouver quelqu'un que tu aimes", effects: { bonds: 10, happiness: 8, energy: 3 }, result: "Vous n'aviez pas besoin de grand-chose pour passer une journée parfaite." },
      { label: "T'offrir une journée rien qu'à toi", effects: { happiness: 10, energy: 8, wealth: -2 }, result: "Tu manges ce que tu veux, lis un peu, et ne vérifies pas l'heure." },
      { label: "Suivre ton instinct, sans plan", effects: { knowledge: 5, happiness: 9, energy: -2 }, result: "Tu te perds un peu. C'est exactement ce qu'il fallait." }
    ]},
    { title: "Le message dans une bouteille", text: "Sur la berge, tu trouves une bouteille avec un mot : « Si tu lis ceci, raconte-moi ce que tu as appris. »", options: [
      { label: "Écrire une réponse et relâcher la bouteille", effects: { knowledge: 7, happiness: 7, bonds: 5 }, result: "Ta lettre part au fil de l'eau. Quelqu'un, quelque part, la trouvera." },
      { label: "Chercher l'auteur du message", effects: { knowledge: 6, bonds: 10, energy: -3 }, result: "Tu découvres une autre personne venue chercher une histoire." },
      { label: "Garder le mot comme souvenir", effects: { happiness: 6, knowledge: 4, energy: 3 }, result: "Tu le glisses dans ton carnet, entre deux idées encore à vivre." }
    ]},
    { title: "Une fenêtre ouverte", text: "Un matin ordinaire, tu remarques qu'une fenêtre que tu n'avais jamais vue donne sur un jardin secret.", options: [
      { label: "Entrer et demander la permission", effects: { bonds: 10, happiness: 8, knowledge: 4 }, result: "On t'accueille avec du thé et une histoire qui commence il y a trente ans." },
      { label: "Laisser un mot avec ton numéro", effects: { bonds: 7, knowledge: 3, happiness: 4 }, result: "Une réponse arrive le lendemain, écrite en lettres très soignées." },
      { label: "Revenir un autre jour avec des fleurs", effects: { happiness: 8, wealth: -2, bonds: 6 }, result: "Le jardinier rit : il attendait justement de la compagnie." }
    ]},
    { title: "Le cercle se referme", text: "Tu repasses devant l'endroit où tout a commencé. La vie a changé, mais le banc est toujours là.", options: [
      { label: "T'asseoir et savourer le chemin", effects: { happiness: 10, energy: 5, knowledge: 5 }, result: "Tu te souviens de beaucoup plus de belles choses que tu ne le croyais." },
      { label: "Appeler la personne qui t'a aidé au début", effects: { bonds: 12, happiness: 9 }, result: "Elle se souvient de tout. Vous riez du début, et vous parlez de la suite." },
      { label: "Laisser un mot pour la prochaine personne", effects: { bonds: 8, knowledge: 7, happiness: 6 }, result: "Tu écris : « Ta vie n'a pas besoin d'être parfaite pour être belle. »" }
    ]}
  ];

  const app = document.getElementById("app");
  let screen = "home";
  let game = null;
  let notice = "";
  let feedback = "";
  let network = null;

  const clamp = (value) => Math.max(0, Math.min(100, value));
  const safe = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6D2B79F5;
      let next = value;
      next = Math.imul(next ^ (next >>> 15), next | 1);
      next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
      return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeDeck(seed) {
    const random = seededRandom(seed);
    const deck = [];
    let previous = -1;
    for (let turn = 0; turn < TOTAL_ROUNDS; turn += 1) {
      let index = Math.floor(random() * EVENTS.length);
      if (EVENTS.length > 1 && index === previous) index = (index + 1 + Math.floor(random() * (EVENTS.length - 1))) % EVENTS.length;
      deck.push(index);
      previous = index;
    }
    return deck;
  }

  function scoreFor(state) {
    const stats = state.stats;
    return Math.round(stats.happiness * .25 + stats.energy * .2 + stats.knowledge * .2 + stats.wealth * .2 + stats.bonds * .15);
  }

  function renderStats(stats) {
    return `<section class="stats-grid" aria-label="Tes jauges de vie">${Object.entries(STAT_NAMES).map(([key, details]) => `
      <div class="stat">
        <div class="stat-heading"><span>${details[1]} ${details[0]}</span><span class="stat-value">${stats[key]}</span></div>
        <div class="stat-track"><div class="stat-fill" style="width:${stats[key]}%"></div></div>
      </div>`).join("")}</section>`;
  }

  function homeTemplate() {
    return `<section class="hero">
      <div class="hero-copy-block">
        <p class="eyebrow">Une aventure pas comme les autres</p>
        <h1>Ta vie.<br><em>Tes choix.</em><br>Le hasard.</h1>
        <p class="hero-copy">Un chien mystérieux, une carrière improbable, un dîner qui tourne mal… Tu as 12 chapitres pour fabriquer une vie qui te ressemble.</p>
        <div class="button-row">
          <button class="button button-primary" data-action="solo">☘️ Jouer en solo</button>
          <button class="button button-secondary" data-action="multiplayer">👯 Jouer entre amis</button>
        </div>
        <p class="fine-print">Gratuit · sans compte · une partie dure environ 5 minutes</p>
      </div>
      <div class="hero-art" aria-label="Une petite maison au milieu d'un paysage verdoyant" role="img">
        <span class="sun"></span><span class="art-cloud">☁️</span><span class="art-bird">🐦</span>
        <div class="house"><span class="house-roof"></span><span class="window window-left"></span><span class="window window-right"></span><span class="house-door"></span></div>
        <span class="hill hill-back"></span><span class="hill"></span>
        <span class="art-caption">LE MONDE EST À TOI</span>
      </div>
    </section>`;
  }

  function setupTemplate() {
    return `<section class="panel panel-narrow">
      <p class="eyebrow">À plusieurs, c'est encore plus drôle</p>
      <h1 class="screen-title">Même hasard,<br>destins différents.</h1>
      <p class="screen-intro">Jusqu'à 6 personnes jouent les mêmes événements et font leurs propres choix. À la fin, on compare les destins. Pas besoin de compte.</p>
      <label class="form-label" for="player-name">Ton prénom</label>
      <input class="text-input" id="player-name" maxlength="18" autocomplete="nickname" placeholder="Comment t'appelle-t-on ?" value="">
      <div class="divider"></div>
      <div class="form-grid">
        <div>
          <button class="button button-primary" style="width:100%" data-action="host">✨ Créer une partie</button>
          <p class="fine-print">Tu partageras un code à tes amis.</p>
        </div>
        <div>
          <label class="form-label" for="room-code">Code de la partie</label>
          <input class="text-input code-input" id="room-code" maxlength="6" placeholder="ABC123" autocomplete="off" value="${safe(new URLSearchParams(location.search).get("room") || "")}">
          <button class="button button-secondary" style="width:100%;margin-top:9px" data-action="join">🔑 Rejoindre</button>
        </div>
      </div>
      <p class="notice" role="status">${safe(notice)}</p>
      <button class="back-link" data-action="home">← Retour à l'accueil</button>
      <p class="fine-print">Les parties en ligne utilisent une connexion directe entre joueurs. L'hôte doit garder sa page ouverte.</p>
    </section>`;
  }

  function playerListTemplate(players, hostView) {
    return `<ul class="player-list">${players.map((player, index) => `<li>
      <span>${index === 0 ? "👑 " : "🌱 "}${safe(player.name)}</span>
      <span class="player-tag">${index === 0 ? "Hôte" : (player.connected === false ? "Déconnecté" : "Prêt")}</span>
    </li>`).join("")}</ul>${hostView ? "" : '<p class="fine-print">Dès que l’hôte est prêt, votre aventure commencera.</p>'}`;
  }

  function lobbyTemplate() {
    const room = network?.room;
    if (!room) return setupTemplate();
    const count = room.players.length;
    const hostView = network.isHost;
    return `<section class="panel panel-narrow">
      <p class="eyebrow">${hostView ? "Ta partie est prête" : "Tu as rejoint la partie"}</p>
      <h1 class="screen-title">${hostView ? "Invite ta bande." : "On y est presque."}</h1>
      <p class="screen-intro">${hostView ? "Envoie ce code à tes amis. Quand tout le monde est là, lancez vos vies en même temps !" : "L'hôte va lancer l'aventure. Garde cette page ouverte."}</p>
      <div class="lobby-code"><div><span class="player-tag">CODE DU SALON</span><br><strong>${safe(room.code)}</strong></div>
        <button class="button button-secondary" data-action="copy-link">Copier le lien</button>
      </div>
      <div class="game-topline"><span class="round-label">Participants</span><span>${count}/${MAX_PLAYERS}</span></div>
      ${playerListTemplate(room.players, hostView)}
      ${hostView ? `<button class="button button-primary" data-action="start-multi" ${count < 2 ? "disabled" : ""}>🚀 ${count < 2 ? "En attente d'un ami…" : "Lancer l'aventure"}</button>` : ""}
      <p class="notice" role="status">${safe(notice)}</p>
      <button class="back-link" data-action="leave">← Quitter le salon</button>
    </section>`;
  }

  function eventTemplate(event) {
    return `<article class="event-card">
      <p class="event-kicker">Chapitre ${game.round + 1} · ${game.age} ans</p>
      <h2 class="event-title">${safe(event.title)}</h2>
      <p class="event-description">${safe(event.text)}</p>
      <div class="choice-list">${event.options.map((option, index) => `<button class="choice" data-action="choose" data-index="${index}">
        <span>${safe(option.label)}</span><span class="choice-arrow" aria-hidden="true">↗</span>
      </button>`).join("")}</div>
      <p class="event-feedback" role="status">${safe(feedback)}</p>
    </article>`;
  }

  function roomScoreTemplate() {
    if (!game.multiplayer || !network?.room?.players) return "";
    const ranked = [...network.room.players].sort((a, b) => b.score - a.score);
    return `<h3 style="margin:22px 0 8px;font-size:13px">Classement provisoire · ${Math.min(...network.room.players.map((p) => p.round))}/${TOTAL_ROUNDS} chapitres terminés</h3>
      <ul class="leaderboard">${ranked.map((player, index) => `<li><span class="rank">${index + 1}</span><strong>${safe(player.name)}</strong><span class="player-tag">${player.round}/${TOTAL_ROUNDS} chapitres</span><span class="score">${player.score}</span></li>`).join("")}</ul>`;
  }

  function gameTemplate() {
    if (game.round >= TOTAL_ROUNDS) return endTemplate();
    const event = EVENTS[game.deck[game.round]];
    return `<section class="panel game-panel">
      <div class="game-topline">
        <span class="round-label">Chapitre <strong>${game.round + 1}</strong> sur ${TOTAL_ROUNDS} · ${game.age} ans</span>
        ${game.multiplayer ? `<span class="room-status ${network?.connection && !network.connection.open ? "offline" : ""}"><span class="status-dot"></span> ${network?.connection && !network.connection.open ? "Hors ligne · " : "Salon "}${safe(network?.room?.code || "")}</span>` : '<span class="player-tag">Ta vie, à ton rythme</span>'}
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${game.round}" aria-valuemin="0" aria-valuemax="${TOTAL_ROUNDS}" aria-label="Progression de la vie"><div class="progress-fill" style="width:${game.round / TOTAL_ROUNDS * 100}%"></div></div>
      ${renderStats(game.stats)}
      ${game.multiplayer ? roomScoreTemplate() : ""}
      ${eventTemplate(event)}
    </section>`;
  }

  function endTemplate() {
    const me = network?.playerId;
    const ranked = game.multiplayer && network?.room?.players ? [...network.room.players].sort((a, b) => b.score - a.score) : [];
    const winner = ranked.length ? ranked[0] : null;
    const recap = game.history.map((item) => `<p class="story-line"><strong>${item.age} ans · ${safe(item.title)}</strong><br>${safe(item.result)}</p>`).join("");
    return `<section class="panel panel-narrow">
      <p class="eyebrow">Fin de ton premier chapitre… ou début d'un autre ?</p>
      <h1 class="screen-title">${game.stats.happiness > 70 ? "Quelle belle vie !" : "Une vie bien remplie."}</h1>
      <div class="end-score">${scoreFor(game)}<small>sur 100</small></div>
      <p class="screen-intro">À ${game.age} ans, ta vie est riche de détours et de rencontres. Pas parfaite, pas prévisible : la tienne.</p>
      ${renderStats(game.stats)}
      ${game.multiplayer ? `<div class="divider"></div><p class="eyebrow">Le classement final</p>
        ${winner ? `<p class="screen-intro">${winner.id === me ? "🏆 Bravo, tu remportes cette vie au hasard !" : `🏆 ${safe(winner.name)} remporte cette manche !`}</p>` : ""}
        <ul class="leaderboard">${ranked.map((player, index) => `<li><span class="rank">${index + 1}</span><strong>${safe(player.name)}${player.id === me ? " (toi)" : ""}</strong><span class="player-tag">Vie terminée</span><span class="score">${player.score}</span></li>`).join("")}</ul>
        <p class="fine-print">${network?.isHost ? "Tu peux partager à nouveau le code du salon pour une autre manche." : "La prochaine manche se lance depuis le salon de l'hôte."}</p>` : ""}
      <div class="divider"></div><h3 style="margin-bottom:4px;font-size:14px">Quelques pages de ta vie</h3>${recap}
      <div class="button-row" style="margin-top:20px">
        <button class="button button-primary" data-action="solo">🌱 Recommencer</button>
        <button class="button button-secondary" data-action="home">Accueil</button>
      </div>
    </section>`;
  }

  function render() {
    app.innerHTML = screen === "home" ? homeTemplate()
      : screen === "setup" ? setupTemplate()
      : screen === "lobby" ? lobbyTemplate()
      : screen === "game" ? gameTemplate()
      : endTemplate();
  }

  function startGame(seed, multiplayer) {
    game = {
      seed,
      deck: makeDeck(seed),
      round: 0,
      age: 18,
      stats: { happiness: 50, energy: 65, knowledge: 40, wealth: 45, bonds: 50 },
      history: [],
      multiplayer
    };
    feedback = "";
    screen = "game";
    render();
  }

  function syncProgress() {
    if (!game?.multiplayer || !network?.room) return;
    const id = network.playerId;
    const localPlayer = network.room.players.find((player) => player.id === id);
    if (localPlayer) {
      localPlayer.round = game.round;
      localPlayer.score = scoreFor(game);
      localPlayer.age = game.age;
      localPlayer.done = game.round >= TOTAL_ROUNDS;
    }
    if (network.isHost) {
      broadcast({ type: "room", room: network.room });
    } else {
      if (network.connection?.open) {
        network.connection.send({ type: "progress", round: game.round, score: scoreFor(game), age: game.age, done: game.round >= TOTAL_ROUNDS });
      }
    }
    render();
  }

  function chooseOption(index) {
    if (!game || game.round >= TOTAL_ROUNDS) return;
    const event = EVENTS[game.deck[game.round]];
    const option = event.options[index];
    if (!option) return;
    Object.entries(option.effects).forEach(([stat, value]) => {
      game.stats[stat] = clamp(game.stats[stat] + value);
    });
    game.history.push({ age: game.age, title: event.title, result: option.result });
    game.round += 1;
    game.age += 3 + (game.round % 3);
    feedback = option.result;
    if (game.round >= TOTAL_ROUNDS) {
      screen = "end";
    }
    syncProgress();
    render();
  }

  function normalizeName(value) {
    const name = value.trim().replace(/\s+/g, " ").slice(0, 18);
    return name || "Aventurier·ère";
  }

  function roomCode() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  }

  function broadcast(message) {
    if (!network?.isHost) return;
    Object.values(network.connections).forEach((connection) => {
      if (connection.open) connection.send(message);
    });
  }

  function refreshRoom() {
    if (screen === "lobby") render();
  }

  function receiveHostMessage(connection, message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "join") {
      if (network.gameStarted) {
        connection.send({ type: "reject", reason: "La partie a déjà commencé." });
        connection.close();
        return;
      }
      if (network.room.players.length >= MAX_PLAYERS) {
        connection.send({ type: "reject", reason: "Ce salon est complet." });
        connection.close();
        return;
      }
      const peerId = connection.peer;
      network.connections[peerId] = connection;
      if (!network.room.players.some((player) => player.id === peerId)) {
        network.room.players.push({ id: peerId, name: normalizeName(message.name), score: 0, round: 0, age: 18, done: false, connected: true });
      }
      connection.send({ type: "room", room: network.room });
      broadcast({ type: "room", room: network.room });
      refreshRoom();
      return;
    }
    if (message.type === "progress") {
      const player = network.room.players.find((item) => item.id === connection.peer);
      if (!player) return;
      player.round = Math.max(0, Math.min(TOTAL_ROUNDS, Number(message.round) || 0));
      player.score = Math.max(0, Math.min(100, Number(message.score) || 0));
      player.age = Math.max(18, Math.min(100, Number(message.age) || 18));
      player.done = Boolean(message.done);
      broadcast({ type: "room", room: network.room });
      render();
    }
  }

  function receiveGuestMessage(message) {
    if (!message || typeof message !== "object") return;
    if (message.type === "reject") {
      notice = message.reason || "Impossible de rejoindre ce salon.";
      network?.connection?.close();
      render();
    } else if (message.type === "room" && message.room) {
      network.room = message.room;
      refreshRoom();
      if (game?.multiplayer) render();
    } else if (message.type === "start") {
      network.room = message.room;
      network.gameStarted = true;
      startGame(message.seed, true);
    }
  }

  function startHosting(name) {
    if (!window.Peer) {
      notice = "Le service de connexion n'a pas chargé. Vérifie ta connexion internet et recharge la page.";
      render();
      return;
    }
    const createPeer = (attempt) => {
      const code = roomCode();
      const peer = new Peer(`vau${code.toLowerCase()}`, { debug: 0 });
      network = {
        peer, room: { code, players: [{ id: "host", name, score: 0, round: 0, age: 18, done: false, connected: true }] },
        isHost: true, playerId: "host", connections: {}, gameStarted: false
      };
      notice = "Connexion en cours…";
      screen = "lobby";
      render();
      peer.on("open", () => {
        notice = "";
        render();
      });
      peer.on("connection", (connection) => {
        connection.on("data", (message) => receiveHostMessage(connection, message));
        connection.on("close", () => {
          const player = network?.room?.players.find((item) => item.id === connection.peer);
          if (player) {
            player.connected = false;
            broadcast({ type: "room", room: network.room });
            refreshRoom();
          }
          if (network) delete network.connections[connection.peer];
        });
      });
      peer.on("error", (error) => {
        const message = error.type === "network" ? "Connexion impossible au service multijoueur."
          : error.type === "peer-unavailable" ? "Salon introuvable."
          : error.type === "unavailable-id" ? "Impossible de créer ce salon."
          : `Connexion multijoueur interrompue (${safe(error.type || "erreur")}).`;
        if (error.type === "unavailable-id" && attempt < 3) {
          peer.destroy();
          createPeer(attempt + 1);
          return;
        }
        if (screen === "game") {
          feedback = `${message} Ta vie continue, mais le classement ne sera plus synchronisé.`;
          render();
          return;
        }
        notice = `${message} Réessaie.`;
        if (screen !== "game") {
          screen = "setup";
          network = null;
          render();
        }
      });
    };
    createPeer(0);
  }

  function joinRoom(name, code) {
    if (!window.Peer) {
      notice = "Le service de connexion n'a pas chargé. Vérifie ta connexion internet et recharge la page.";
      render();
      return;
    }
    const normalizedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (normalizedCode.length !== 6) {
      notice = "Le code du salon doit contenir 6 caractères.";
      render();
      return;
    }
    const peer = new Peer({ debug: 0 });
    network = { peer, room: { code: normalizedCode, players: [] }, isHost: false, playerId: "", connection: null, gameStarted: false };
    notice = "Recherche du salon…";
    screen = "lobby";
    render();
    peer.on("open", (id) => {
      if (!network) return;
      network.playerId = id;
      const connection = peer.connect(`vau${normalizedCode.toLowerCase()}`, { reliable: true });
      network.connection = connection;
      connection.on("open", () => {
        connection.send({ type: "join", name });
        notice = "";
        render();
      });
      connection.on("data", receiveGuestMessage);
      connection.on("close", () => {
        if (!network || screen === "home") return;
        if (screen === "game") {
          feedback = "La connexion au salon a été interrompue. Ta vie continue en local.";
        } else {
          notice = "La connexion au salon a été interrompue.";
        }
        render();
      });
    });
    peer.on("error", (error) => {
      const message = error.type === "peer-unavailable" ? "Salon introuvable."
        : error.type === "network" ? "Connexion impossible au service multijoueur."
        : `Connexion interrompue (${safe(error.type || "erreur")}).`;
      if (screen === "game") {
        feedback = `${message} Ta vie continue, mais le classement ne sera plus synchronisé.`;
        render();
        return;
      }
      notice = `${message} Vérifie le code et réessaie.`;
      screen = "setup";
      network = null;
      render();
    });
  }

  function handleAction(button) {
    const action = button.dataset.action;
    if (action === "home") {
      leaveRoom();
      screen = "home";
      notice = "";
      render();
    } else if (action === "solo") {
      leaveRoom();
      startGame(crypto.getRandomValues(new Uint32Array(1))[0], false);
    } else if (action === "multiplayer") {
      leaveRoom();
      screen = "setup";
      notice = "";
      render();
    } else if (action === "host") {
      const name = normalizeName(document.getElementById("player-name")?.value || "");
      startHosting(name);
    } else if (action === "join") {
      const name = normalizeName(document.getElementById("player-name")?.value || "");
      const code = document.getElementById("room-code")?.value || "";
      joinRoom(name, code);
    } else if (action === "copy-link") {
      const url = new URL(location.href);
      url.searchParams.set("room", network.room.code);
      navigator.clipboard.writeText(url.toString()).then(() => {
        notice = "Lien copié ! Envoie-le à tes amis.";
        render();
      }).catch(() => {
        notice = `Code à partager : ${network.room.code}`;
        render();
      });
    } else if (action === "start-multi" && network?.isHost && network.room.players.length > 1) {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      network.gameStarted = true;
      network.room.seed = seed;
      broadcast({ type: "start", seed, room: network.room });
      startGame(seed, true);
    } else if (action === "leave") {
      leaveRoom();
      screen = "setup";
      notice = "";
      render();
    } else if (action === "choose") {
      chooseOption(Number(button.dataset.index));
    }
  }

  function leaveRoom() {
    if (network?.connection) network.connection.close();
    if (network?.peer && !network.peer.destroyed) network.peer.destroy();
    network = null;
  }

  app.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (button && !button.disabled) handleAction(button);
  });

  app.addEventListener("input", (event) => {
    if (event.target.id === "room-code") {
      const position = event.target.selectionStart;
      event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      event.target.setSelectionRange(position, position);
    }
  });

  window.addEventListener("beforeunload", () => {
    if (network?.peer && !network.peer.destroyed) network.peer.destroy();
  });

  render();
})();
