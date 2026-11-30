export const UNITS = [
  {
    "id": "hira",
    "title": "Hiragana: primeros pasos",
    "desc": "Reconoce las sílabas básicas.",
    "notes": [
      "El hiragana representa sonidos, no letras del alfabeto español. Las cinco vocales son あ a · い i · う u · え e · お o.",
      "か ka · き ki · く ku · け ke · こ ko. さ sa · し shi · す su · せ se · そ so.",
      "た ta · ち chi · つ tsu · て te · と to. な na · に ni · ぬ nu · ね ne · の no.",
      "は ha · ひ hi · ふ fu · へ he · ほ ho. ま ma · み mi · む mu · め me · も mo.",
      "や ya · ゆ yu · よ yo. ら ra · り ri · る ru · れ re · ろ ro. わ wa · を o · ん n. Como partícula, は se lee wa y へ se lee e.",
      "Usamos romaji de estilo Hepburn: し shi, ち chi, つ tsu y ふ fu. El romaji es una ayuda temporal, no una guía de pronunciación exacta."
    ],
    "qs": [
      {
        "id": "hira-0",
        "q": "¿Cómo se lee あ?",
        "opts": [
          "a",
          "ki",
          "su",
          "e"
        ],
        "a": 0,
        "why": "あ se lee a."
      },
      {
        "id": "hira-1",
        "q": "¿Cómo se lee き?",
        "opts": [
          "ki",
          "a",
          "su",
          "e"
        ],
        "a": 0,
        "why": "き se lee ki."
      },
      {
        "id": "hira-2",
        "q": "¿Cómo se lee す?",
        "opts": [
          "su",
          "a",
          "ki",
          "e"
        ],
        "a": 0,
        "why": "す se lee su."
      },
      {
        "id": "hira-3",
        "q": "¿Cómo se lee え?",
        "opts": [
          "e",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "え se lee e."
      },
      {
        "id": "hira-4",
        "q": "¿Cómo se lee お?",
        "opts": [
          "o",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "お se lee o."
      },
      {
        "id": "hira-5",
        "q": "¿Cómo se lee し?",
        "opts": [
          "shi",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "し se lee shi."
      },
      {
        "id": "hira-6",
        "q": "¿Cómo se lee ち?",
        "opts": [
          "chi",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "ち se lee chi."
      },
      {
        "id": "hira-7",
        "q": "¿Cómo se lee つ?",
        "opts": [
          "tsu",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "つ se lee tsu."
      },
      {
        "id": "hira-8",
        "q": "¿Cómo se lee ふ?",
        "opts": [
          "fu",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "ふ se lee fu."
      },
      {
        "id": "hira-9",
        "q": "¿Cómo se lee ん?",
        "opts": [
          "n",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "ん se lee n."
      },
      {
        "id": "hira-10",
        "q": "¿Cómo se lee ね?",
        "opts": [
          "ne",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "ね se lee ne."
      },
      {
        "id": "hira-11",
        "q": "¿Cómo se lee め?",
        "opts": [
          "me",
          "a",
          "ki",
          "su"
        ],
        "a": 0,
        "why": "め se lee me."
      }
    ]
  },
  {
    "id": "hira-sounds",
    "title": "Hiragana: sonidos que cambian",
    "desc": "Dakuten, combinaciones y pausas.",
    "notes": [
      "Los dos trazos ゛cambian sonidos: か ka → が ga, さ sa → ざ za, た ta → だ da, は ha → ば ba. El círculo ゜da は ha → ぱ pa.",
      "が ga · ぎ gi · ぐ gu · げ ge · ご go. ざ za · じ ji · ず zu · ぜ ze · ぞ zo. だ da · ぢ ji · づ zu · で de · ど do.",
      "ば ba · び bi · ぶ bu · べ be · ぼ bo. ぱ pa · ぴ pi · ぷ pu · ぺ pe · ぽ po.",
      "Una ゃ, ゅ o ょ pequeña se combina con el kana anterior: きゃ kya, しゅ shu, ちょ cho, りょ ryo. No es lo mismo きや kiya que きゃ kya.",
      "La っ pequeña marca una pausa o consonante doble: きって kitte (sello), がっこう gakkou (escuela). Las vocales largas también cuentan: おばさん obasan (tía), おばあさん obaasan (abuela)."
    ],
    "qs": [
      {
        "id": "hira-sounds-0",
        "q": "¿Cómo se lee が?",
        "opts": [
          "ga",
          "shu",
          "pa",
          "ji"
        ],
        "a": 0,
        "why": "が se lee ga."
      },
      {
        "id": "hira-sounds-1",
        "q": "¿Cómo se lee しゅ?",
        "opts": [
          "shu",
          "ga",
          "pa",
          "ji"
        ],
        "a": 0,
        "why": "しゅ se lee shu."
      },
      {
        "id": "hira-sounds-2",
        "q": "¿Cómo se lee ぱ?",
        "opts": [
          "pa",
          "ga",
          "shu",
          "ji"
        ],
        "a": 0,
        "why": "ぱ se lee pa."
      },
      {
        "id": "hira-sounds-3",
        "q": "¿Cómo se lee じ?",
        "opts": [
          "ji",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "じ se lee ji."
      },
      {
        "id": "hira-sounds-4",
        "q": "¿Cómo se lee きゃ?",
        "opts": [
          "kya",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "きゃ se lee kya."
      },
      {
        "id": "hira-sounds-5",
        "q": "¿Cómo se lee ちょ?",
        "opts": [
          "cho",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "ちょ se lee cho."
      },
      {
        "id": "hira-sounds-6",
        "q": "¿Cómo se lee りょ?",
        "opts": [
          "ryo",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "りょ se lee ryo."
      },
      {
        "id": "hira-sounds-7",
        "q": "¿Cómo se lee きって?",
        "opts": [
          "kitte",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "きって se lee kitte."
      },
      {
        "id": "hira-sounds-8",
        "q": "¿Cómo se lee がっこう?",
        "opts": [
          "gakkou",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "がっこう se lee gakkou."
      },
      {
        "id": "hira-sounds-9",
        "q": "¿Cómo se lee おばあさん?",
        "opts": [
          "obaasan",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "おばあさん se lee obaasan."
      },
      {
        "id": "hira-sounds-10",
        "q": "¿Cómo se lee びょういん?",
        "opts": [
          "byouin",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "びょういん se lee byouin."
      },
      {
        "id": "hira-sounds-11",
        "q": "¿Cómo se lee ぎゅうにゅう?",
        "opts": [
          "gyuunyuu",
          "ga",
          "shu",
          "pa"
        ],
        "a": 0,
        "why": "ぎゅうにゅう se lee gyuunyuu."
      }
    ]
  },
  {
    "id": "kata",
    "title": "Katakana: reconocer el otro silabario",
    "desc": "Préstamos, nombres y sonidos básicos.",
    "notes": [
      "El katakana representa los mismos sonidos que el hiragana. Se usa mucho en palabras tomadas de otros idiomas y nombres extranjeros.",
      "ア a · イ i · ウ u · エ e · オ o. カ ka · キ ki · ク ku · ケ ke · コ ko.",
      "サ sa · シ shi · ス su · セ se · ソ so. タ ta · チ chi · ツ tsu · テ te · ト to.",
      "ナ na · ニ ni · ヌ nu · ネ ne · ノ no. ハ ha · ヒ hi · フ fu · ヘ he · ホ ho.",
      "マ ma · ミ mi · ム mu · メ me · モ mo. ヤ ya · ユ yu · ヨ yo. ラ ra · リ ri · ル ru · レ re · ロ ro. ワ wa · ヲ o · ン n.",
      "Distingue シ shi de ツ tsu y ソ so de ン n. Fíjate en la inclinación de los trazos."
    ],
    "qs": [
      {
        "id": "kata-0",
        "q": "¿Cómo se lee ア?",
        "opts": [
          "a",
          "shi",
          "n",
          "ka"
        ],
        "a": 0,
        "why": "ア se lee a."
      },
      {
        "id": "kata-1",
        "q": "¿Cómo se lee シ?",
        "opts": [
          "shi",
          "a",
          "n",
          "ka"
        ],
        "a": 0,
        "why": "シ se lee shi."
      },
      {
        "id": "kata-2",
        "q": "¿Cómo se lee ン?",
        "opts": [
          "n",
          "a",
          "shi",
          "ka"
        ],
        "a": 0,
        "why": "ン se lee n."
      },
      {
        "id": "kata-3",
        "q": "¿Cómo se lee カ?",
        "opts": [
          "ka",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "カ se lee ka."
      },
      {
        "id": "kata-4",
        "q": "¿Cómo se lee キ?",
        "opts": [
          "ki",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "キ se lee ki."
      },
      {
        "id": "kata-5",
        "q": "¿Cómo se lee ツ?",
        "opts": [
          "tsu",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "ツ se lee tsu."
      },
      {
        "id": "kata-6",
        "q": "¿Cómo se lee ソ?",
        "opts": [
          "so",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "ソ se lee so."
      },
      {
        "id": "kata-7",
        "q": "¿Cómo se lee ス?",
        "opts": [
          "su",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "ス se lee su."
      },
      {
        "id": "kata-8",
        "q": "¿Cómo se lee コ?",
        "opts": [
          "ko",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "コ se lee ko."
      },
      {
        "id": "kata-9",
        "q": "¿Cómo se lee リ?",
        "opts": [
          "ri",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "リ se lee ri."
      },
      {
        "id": "kata-10",
        "q": "¿Cómo se lee ウ?",
        "opts": [
          "u",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "ウ se lee u."
      },
      {
        "id": "kata-11",
        "q": "¿Cómo se lee エ?",
        "opts": [
          "e",
          "a",
          "shi",
          "n"
        ],
        "a": 0,
        "why": "エ se lee e."
      }
    ]
  },
  {
    "id": "kata-sounds",
    "title": "Katakana: palabras y vocales largas",
    "desc": "Lee sin saltarte el signo ー.",
    "notes": [
      "En katakana, ー alarga la vocal anterior: コーヒー koohii (café), タクシー takushii (taxi). Aquí escribimos las vocales dobles en romaji.",
      "Los dakuten y el círculo funcionan igual: ガ ga, ジ ji, バ ba, パ pa. Las combinaciones pequeñas también: シャ sha, チョ cho.",
      "La ッ pequeña dobla la consonante siguiente: ベッド beddo (cama). ティ representa ti en préstamos.",
      "Prueba estas palabras: カメラ kamera (cámara), テレビ terebi (televisión), ラジオ rajio (radio), バス basu (autobús), パン pan (pan)."
    ],
    "qs": [
      {
        "id": "kata-sounds-0",
        "q": "¿Cómo se lee コーヒー?",
        "opts": [
          "koohii",
          "beddo",
          "shatsu",
          "kamera"
        ],
        "a": 0,
        "why": "コーヒー se lee koohii."
      },
      {
        "id": "kata-sounds-1",
        "q": "¿Cómo se lee ベッド?",
        "opts": [
          "beddo",
          "koohii",
          "shatsu",
          "kamera"
        ],
        "a": 0,
        "why": "ベッド se lee beddo."
      },
      {
        "id": "kata-sounds-2",
        "q": "¿Cómo se lee シャツ?",
        "opts": [
          "shatsu",
          "koohii",
          "beddo",
          "kamera"
        ],
        "a": 0,
        "why": "シャツ se lee shatsu."
      },
      {
        "id": "kata-sounds-3",
        "q": "¿Cómo se lee カメラ?",
        "opts": [
          "kamera",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "カメラ se lee kamera."
      },
      {
        "id": "kata-sounds-4",
        "q": "¿Cómo se lee テレビ?",
        "opts": [
          "terebi",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "テレビ se lee terebi."
      },
      {
        "id": "kata-sounds-5",
        "q": "¿Cómo se lee ラジオ?",
        "opts": [
          "rajio",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "ラジオ se lee rajio."
      },
      {
        "id": "kata-sounds-6",
        "q": "¿Cómo se lee バス?",
        "opts": [
          "basu",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "バス se lee basu."
      },
      {
        "id": "kata-sounds-7",
        "q": "¿Cómo se lee パン?",
        "opts": [
          "pan",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "パン se lee pan."
      },
      {
        "id": "kata-sounds-8",
        "q": "¿Cómo se lee タクシー?",
        "opts": [
          "takushii",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "タクシー se lee takushii."
      },
      {
        "id": "kata-sounds-9",
        "q": "¿Cómo se lee チョコ?",
        "opts": [
          "choko",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "チョコ se lee choko."
      },
      {
        "id": "kata-sounds-10",
        "q": "¿Cómo se lee パーティー?",
        "opts": [
          "paatii",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "パーティー se lee paatii."
      },
      {
        "id": "kata-sounds-11",
        "q": "¿Cómo se lee ギター?",
        "opts": [
          "gitaa",
          "koohii",
          "beddo",
          "shatsu"
        ],
        "a": 0,
        "why": "ギター se lee gitaa."
      }
    ]
  },
  {
    "id": "words",
    "title": "Palabras del día a día",
    "desc": "Un pequeño vocabulario que sí vas a usar.",
    "notes": [
      "みず mizu = agua · ほん hon = libro · ねこ neko = gato · いぬ inu = perro.",
      "やま yama = montaña · くるま kuruma = coche · えき eki = estación · がっこう gakkou = escuela.",
      "ともだち tomodachi = amigo/a · おんがく ongaku = música · きょう kyou = hoy · あした ashita = mañana (el día siguiente).",
      "El japonés no suele marcar plural ni género en estos sustantivos: ともだち puede ser amigo, amiga o amigos según el contexto."
    ],
    "qs": [
      {
        "id": "words-0",
        "q": "¿Qué significa みず (mizu)?",
        "opts": [
          "agua",
          "libro",
          "gato",
          "perro"
        ],
        "a": 0,
        "why": "みず (mizu) significa «agua»."
      },
      {
        "id": "words-1",
        "q": "¿Qué significa ほん (hon)?",
        "opts": [
          "libro",
          "agua",
          "gato",
          "perro"
        ],
        "a": 0,
        "why": "ほん (hon) significa «libro»."
      },
      {
        "id": "words-2",
        "q": "¿Qué significa ねこ (neko)?",
        "opts": [
          "gato",
          "agua",
          "libro",
          "perro"
        ],
        "a": 0,
        "why": "ねこ (neko) significa «gato»."
      },
      {
        "id": "words-3",
        "q": "¿Qué significa いぬ (inu)?",
        "opts": [
          "perro",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "いぬ (inu) significa «perro»."
      },
      {
        "id": "words-4",
        "q": "¿Qué significa やま (yama)?",
        "opts": [
          "montaña",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "やま (yama) significa «montaña»."
      },
      {
        "id": "words-5",
        "q": "¿Qué significa くるま (kuruma)?",
        "opts": [
          "coche",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "くるま (kuruma) significa «coche»."
      },
      {
        "id": "words-6",
        "q": "¿Qué significa えき (eki)?",
        "opts": [
          "estación",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "えき (eki) significa «estación»."
      },
      {
        "id": "words-7",
        "q": "¿Qué significa がっこう (gakkou)?",
        "opts": [
          "escuela",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "がっこう (gakkou) significa «escuela»."
      },
      {
        "id": "words-8",
        "q": "¿Qué significa ともだち (tomodachi)?",
        "opts": [
          "amigo/a",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "ともだち (tomodachi) significa «amigo/a»."
      },
      {
        "id": "words-9",
        "q": "¿Qué significa おんがく (ongaku)?",
        "opts": [
          "música",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "おんがく (ongaku) significa «música»."
      },
      {
        "id": "words-10",
        "q": "¿Qué significa きょう (kyou)?",
        "opts": [
          "hoy",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "きょう (kyou) significa «hoy»."
      },
      {
        "id": "words-11",
        "q": "¿Qué significa あした (ashita)?",
        "opts": [
          "mañana (el día siguiente)",
          "agua",
          "libro",
          "gato"
        ],
        "a": 0,
        "why": "あした (ashita) significa «mañana (el día siguiente)»."
      }
    ]
  },
  {
    "id": "greetings",
    "title": "Saludos y pequeñas respuestas",
    "desc": "Elige la expresión según la situación.",
    "notes": [
      "こんにちは konnichiwa = hola / buenas tardes. Aunque termina en は, aquí se pronuncia wa. おはようございます ohayou gozaimasu = buenos días (cortés).",
      "こんばんは konbanwa = buenas noches (al saludar). おやすみなさい oyasuminasai = buenas noches (al irse a dormir).",
      "ありがとうございます arigatou gozaimasu = gracias (cortés). すみません sumimasen = disculpe / perdón; también se usa para llamar la atención.",
      "はじめまして hajimemashite = encantado/a (al conocerse). よろしくおねがいします yoroshiku onegaishimasu es una fórmula al empezar una relación: algo como «un placer / cuento contigo», según el contexto.",
      "はい hai = sí · いいえ iie = no · またね mata ne = hasta luego (informal) · いただきます itadakimasu se dice antes de comer."
    ],
    "qs": [
      {
        "id": "greetings-0",
        "q": "¿Qué significa こんにちは (konnichiwa)?",
        "opts": [
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)",
          "buenos días (cortés)"
        ],
        "a": 0,
        "why": "こんにちは (konnichiwa) significa «hola / buenas tardes»."
      },
      {
        "id": "greetings-1",
        "q": "¿Qué significa すみません (sumimasen)?",
        "opts": [
          "disculpe / perdón",
          "hola / buenas tardes",
          "encantado/a (al conocerse)",
          "buenos días (cortés)"
        ],
        "a": 0,
        "why": "すみません (sumimasen) significa «disculpe / perdón»."
      },
      {
        "id": "greetings-2",
        "q": "¿Qué significa はじめまして (hajimemashite)?",
        "opts": [
          "encantado/a (al conocerse)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "buenos días (cortés)"
        ],
        "a": 0,
        "why": "はじめまして (hajimemashite) significa «encantado/a (al conocerse)»."
      },
      {
        "id": "greetings-3",
        "q": "¿Qué significa おはようございます (ohayou gozaimasu)?",
        "opts": [
          "buenos días (cortés)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "おはようございます (ohayou gozaimasu) significa «buenos días (cortés)»."
      },
      {
        "id": "greetings-4",
        "q": "¿Qué significa こんばんは (konbanwa)?",
        "opts": [
          "buenas noches (al saludar)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "こんばんは (konbanwa) significa «buenas noches (al saludar)»."
      },
      {
        "id": "greetings-5",
        "q": "¿Qué significa おやすみなさい (oyasuminasai)?",
        "opts": [
          "buenas noches (al irse a dormir)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "おやすみなさい (oyasuminasai) significa «buenas noches (al irse a dormir)»."
      },
      {
        "id": "greetings-6",
        "q": "¿Qué significa ありがとうございます (arigatou gozaimasu)?",
        "opts": [
          "gracias (cortés)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "ありがとうございます (arigatou gozaimasu) significa «gracias (cortés)»."
      },
      {
        "id": "greetings-7",
        "q": "¿Qué significa はい (hai)?",
        "opts": [
          "sí",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "はい (hai) significa «sí»."
      },
      {
        "id": "greetings-8",
        "q": "¿Qué significa いいえ (iie)?",
        "opts": [
          "no",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "いいえ (iie) significa «no»."
      },
      {
        "id": "greetings-9",
        "q": "¿Qué significa またね (mata ne)?",
        "opts": [
          "hasta luego (informal)",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "またね (mata ne) significa «hasta luego (informal)»."
      },
      {
        "id": "greetings-10",
        "q": "¿Qué significa いただきます (itadakimasu)?",
        "opts": [
          "fórmula antes de comer",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "いただきます (itadakimasu) significa «fórmula antes de comer»."
      },
      {
        "id": "greetings-11",
        "q": "¿Qué significa よろしくおねがいします (yoroshiku onegaishimasu)?",
        "opts": [
          "fórmula al empezar una relación",
          "hola / buenas tardes",
          "disculpe / perdón",
          "encantado/a (al conocerse)"
        ],
        "a": 0,
        "why": "よろしくおねがいします (yoroshiku onegaishimasu) significa «fórmula al empezar una relación»."
      }
    ]
  },
  {
    "id": "copula",
    "title": "Presentarte y hacer preguntas",
    "desc": "は, です, か y の en frases sencillas.",
    "notes": [
      "わたしはアキラです。Watashi wa el usuario desu. = Soy el usuario. は marca el tema y se lee wa. です aporta cortesía; no equivale siempre a «ser».",
      "がくせいです。Gakusei desu. = Soy estudiante (si hablamos de mí). Se omite lo que ya se entiende por el contexto.",
      "がくせいですか。Gakusei desu ka. = ¿Eres estudiante? En este patrón, か marca la pregunta.",
      "がくせいではありません。Gakusei dewa arimasen. = No soy estudiante. じゃありません ja arimasen es otra forma cortés habitual.",
      "わたしのほん watashi no hon = mi libro. の une sustantivos y puede indicar posesión. これ kore = esto; それ sore = eso; あれ are = aquello."
    ],
    "qs": [
      {
        "id": "copula-0",
        "q": "Completa «Soy el usuario»: わたし＿アキラです。",
        "opts": [
          "は",
          "を",
          "で",
          "か"
        ],
        "a": 0,
        "why": "は (wa) marca el tema: watashi wa el usuario desu."
      },
      {
        "id": "copula-1",
        "q": "¿Qué significa がくせいですか (gakusei desu ka)?",
        "opts": [
          "¿Eres estudiante?",
          "Soy profesor.",
          "No soy estudiante.",
          "Este es mi libro."
        ],
        "a": 0,
        "why": "がくせい es estudiante; か convierte este patrón en pregunta."
      },
      {
        "id": "copula-2",
        "q": "Elige «mi libro».",
        "opts": [
          "わたしのほん",
          "わたしをほん",
          "わたしでほん",
          "わたしかほん"
        ],
        "a": 0,
        "why": "の une わたし y ほん: watashi no hon, mi libro."
      },
      {
        "id": "copula-3",
        "q": "¿Cómo se lee は cuando marca el tema?",
        "opts": [
          "wa",
          "ha",
          "ba",
          "pa"
        ],
        "a": 0,
        "why": "La partícula de tema は se pronuncia wa."
      },
      {
        "id": "copula-4",
        "q": "Elige «No soy estudiante» en estilo cortés.",
        "opts": [
          "がくせいではありません。",
          "がくせいです。",
          "がくせいですか。",
          "がくせいのほん。"
        ],
        "a": 0,
        "why": "ではありません (dewa arimasen) es una negación cortés de este patrón."
      },
      {
        "id": "copula-5",
        "q": "¿Qué significa これ (kore)?",
        "opts": [
          "esto",
          "eso",
          "aquello",
          "dónde"
        ],
        "a": 0,
        "why": "これ señala algo cercano a quien habla."
      },
      {
        "id": "copula-6",
        "q": "¿Qué añade normalmente か al final de este patrón con です?",
        "opts": [
          "una pregunta",
          "posesión",
          "pasado",
          "plural"
        ],
        "a": 0,
        "why": "ですか se usa para hacer una pregunta cortés."
      },
      {
        "id": "copula-7",
        "q": "En «ほんです» hablando de un objeto, ¿qué significa ほん (hon)?",
        "opts": [
          "libro",
          "agua",
          "amigo",
          "estación"
        ],
        "a": 0,
        "why": "ほん significa libro: hon desu, es un libro."
      },
      {
        "id": "copula-8",
        "q": "Traduce それはわたしのほんです。 (Sore wa watashi no hon desu.)",
        "opts": [
          "Ese es mi libro.",
          "Soy estudiante.",
          "¿Dónde está el libro?",
          "No tengo libro."
        ],
        "a": 0,
        "why": "それ es eso; わたしのほん es mi libro."
      }
    ]
  },
  {
    "id": "particles",
    "title": "Qué, dónde y adónde",
    "desc": "を, で y に con funciones concretas.",
    "notes": [
      "みずをのみます。Mizu o nomimasu. = Bebo agua. を marca aquí el objeto directo y se pronuncia o.",
      "としょかんでべんきょうします。Toshokan de benkyou shimasu. = Estudio en la biblioteca. で marca el lugar donde ocurre una acción.",
      "にほんにいきます。Nihon ni ikimasu. = Voy a Japón. に marca aquí el destino. へ (e) también puede señalar la dirección, pero no aparece como alternativa en estos ejercicios.",
      "しちじにおきます。Shichiji ni okimasu. = Me levanto a las siete. に puede señalar una hora concreta.",
      "へやにねこがいます。Heya ni neko ga imasu. = Hay un gato en la habitación. に marca la ubicación; が señala lo que existe. No confundas esta ubicación con el lugar de una acción marcado con で."
    ],
    "qs": [
      {
        "id": "particles-0",
        "q": "Bebo agua: みず＿のみます。",
        "opts": [
          "を",
          "で",
          "はありません",
          "か"
        ],
        "a": 0,
        "why": "を (o) marca lo que bebes: mizu o nomimasu."
      },
      {
        "id": "particles-1",
        "q": "Estudio en la biblioteca: としょかん＿べんきょうします。",
        "opts": [
          "で",
          "を",
          "の",
          "か"
        ],
        "a": 0,
        "why": "で marca el lugar de la acción de estudiar."
      },
      {
        "id": "particles-2",
        "q": "Voy a Japón: にほん＿いきます。",
        "opts": [
          "に",
          "を",
          "が",
          "の"
        ],
        "a": 0,
        "why": "に marca el destino en este patrón."
      },
      {
        "id": "particles-3",
        "q": "Leo un libro: ほん＿よみます。",
        "opts": [
          "を",
          "に",
          "で",
          "の"
        ],
        "a": 0,
        "why": "El libro es el objeto de leer: hon o yomimasu."
      },
      {
        "id": "particles-4",
        "q": "Como en casa: うち＿たべます。",
        "opts": [
          "で",
          "を",
          "の",
          "か"
        ],
        "a": 0,
        "why": "で marca dónde tiene lugar la acción de comer."
      },
      {
        "id": "particles-5",
        "q": "Me levanto a las siete: しちじ＿おきます。",
        "opts": [
          "に",
          "を",
          "で",
          "の"
        ],
        "a": 0,
        "why": "Con una hora concreta usamos に en este patrón."
      },
      {
        "id": "particles-6",
        "q": "Hay un gato en la habitación: へや＿ねこがいます。",
        "opts": [
          "に",
          "を",
          "で",
          "の"
        ],
        "a": 0,
        "why": "Con います, に señala dónde está el gato."
      },
      {
        "id": "particles-7",
        "q": "¿Cómo se pronuncia la partícula を en el japonés estándar actual?",
        "opts": [
          "o",
          "wo (siempre)",
          "wa",
          "u"
        ],
        "a": 0,
        "why": "Se escribe を, pero como partícula normalmente se pronuncia o."
      },
      {
        "id": "particles-8",
        "q": "¿Qué marca で en カフェでコーヒーをのみます?",
        "opts": [
          "el lugar de la acción",
          "el objeto bebido",
          "la posesión",
          "una pregunta"
        ],
        "a": 0,
        "why": "Kafe de koohii o nomimasu: bebo café en una cafetería. で marca el lugar."
      }
    ]
  },
  {
    "id": "verbs",
    "title": "Lo que haces, lo que no y lo que hiciste",
    "desc": "Verbos en estilo cortés: ます y sus cambios.",
    "notes": [
      "のみます nomimasu = bebo / beberé. よみます yomimasu = leo / leeré. たべます tabemasu = como / comeré. El no pasado puede ser hábito o futuro según el contexto.",
      "Para negar, cambia ます por ません: のみません nomimasen = no bebo / no beberé.",
      "Para pasado afirmativo, cambia ます por ました: たべました tabemashita = comí. Para pasado negativo, ませんでした: たべませんでした tabemasen deshita = no comí.",
      "いきます ikimasu = voy · きます kimasu = vengo · します shimasu = hago. Estos patrones son de estilo cortés; no explican todavía todas las formas de diccionario."
    ],
    "qs": [
      {
        "id": "verbs-0",
        "q": "Negativo cortés de たべます (tabemasu).",
        "opts": [
          "たべません",
          "たべました",
          "たべますか",
          "たべもの"
        ],
        "a": 0,
        "why": "Cambiamos ます por ません: tabemasen, no como / no comeré."
      },
      {
        "id": "verbs-1",
        "q": "¿Qué significa のみました (nomimashita)?",
        "opts": [
          "bebí / bebió",
          "no bebo",
          "beberé, seguro",
          "beber (diccionario)"
        ],
        "a": 0,
        "why": "ました marca pasado afirmativo cortés; la persona depende del contexto."
      },
      {
        "id": "verbs-2",
        "q": "Pasado negativo cortés de いきます (ikimasu).",
        "opts": [
          "いきませんでした",
          "いきました",
          "いきます",
          "いきません"
        ],
        "a": 0,
        "why": "ませんでした marca pasado negativo cortés: no fui / no fue."
      },
      {
        "id": "verbs-3",
        "q": "Elige «Leo / leeré» en estilo cortés.",
        "opts": [
          "よみます",
          "よみました",
          "よみません",
          "よみませんでした"
        ],
        "a": 0,
        "why": "よみます (yomimasu) es no pasado afirmativo cortés."
      },
      {
        "id": "verbs-4",
        "q": "Elige «No bebo / no beberé».",
        "opts": [
          "のみません",
          "のみました",
          "のみます",
          "のみませんでした"
        ],
        "a": 0,
        "why": "のみません (nomimasen) es no pasado negativo cortés."
      },
      {
        "id": "verbs-5",
        "q": "Elige «Comí» en estilo cortés.",
        "opts": [
          "たべました",
          "たべます",
          "たべません",
          "たべませんでした"
        ],
        "a": 0,
        "why": "たべました (tabemashita) es pasado afirmativo cortés."
      },
      {
        "id": "verbs-6",
        "q": "¿Qué significa きます (kimasu)?",
        "opts": [
          "vengo / vendré",
          "voy / iré",
          "como / comeré",
          "leo / leeré"
        ],
        "a": 0,
        "why": "きます es la forma cortés no pasada de 来る (kuru), venir."
      },
      {
        "id": "verbs-7",
        "q": "¿Qué significa しませんでした (shimasen deshita)?",
        "opts": [
          "no hice / no hizo",
          "hago / hace",
          "hice / hizo",
          "no hago / no hace"
        ],
        "a": 0,
        "why": "しませんでした es pasado negativo cortés de します, hacer."
      },
      {
        "id": "verbs-8",
        "q": "¿Puede たべます (tabemasu) hablar del futuro?",
        "opts": [
          "Sí, según el contexto.",
          "No, solo del pasado.",
          "Solo si termina en か.",
          "Solo cuando lleva の."
        ],
        "a": 0,
        "why": "El no pasado japonés puede describir hábitos y hechos futuros según el contexto."
      }
    ]
  },
  {
    "id": "adjectives",
    "title": "Describir y decir qué te gusta",
    "desc": "Adjetivos en い, adjetivos en な y 好き.",
    "notes": [
      "おいしい oishii = rico / delicioso. Es un adjetivo en い: おいしいです oishii desu = está rico (cortés).",
      "En estos adjetivos, sustituye la い final por くない para negar: おいしくない oishikunai = no está rico. Para pasado: おいしかった oishikatta = estaba rico.",
      "しずか shizuka = tranquilo. Delante de un nombre usa な: しずかなまち shizuka na machi = una ciudad tranquila. Al terminar una frase cortés: しずかです shizuka desu.",
      "きれい kirei (bonito / limpio) termina en el sonido i, pero es de tipo な: きれいなへや kirei na heya = una habitación bonita / limpia.",
      "おんがくがすきです。Ongaku ga suki desu. = Me gusta la música. 好き (すき suki) funciona como adjetivo de tipo な, no como el verbo español «gustar»."
    ],
    "qs": [
      {
        "id": "adjectives-0",
        "q": "Negativo de おいしい (oishii).",
        "opts": [
          "おいしくない",
          "おいしいない",
          "おいしかった",
          "おいしいな"
        ],
        "a": 0,
        "why": "Quitamos la い final y añadimos くない: oishikunai."
      },
      {
        "id": "adjectives-1",
        "q": "Una ciudad tranquila: しずか＿まち。",
        "opts": [
          "な",
          "い",
          "を",
          "か"
        ],
        "a": 0,
        "why": "しずか es de tipo な: shizuka na machi."
      },
      {
        "id": "adjectives-2",
        "q": "Me gusta la música: おんがく＿すきです。",
        "opts": [
          "が",
          "を",
          "で",
          "に"
        ],
        "a": 0,
        "why": "En este patrón, lo que gusta se marca con が: ongaku ga suki desu."
      },
      {
        "id": "adjectives-3",
        "q": "Pasado afirmativo de おいしい (oishii).",
        "opts": [
          "おいしかった",
          "おいしいでした",
          "おいしくない",
          "おいしいな"
        ],
        "a": 0,
        "why": "La い final pasa a かった: oishikatta, estaba rico."
      },
      {
        "id": "adjectives-4",
        "q": "Una habitación bonita: きれい＿へや。",
        "opts": [
          "な",
          "い",
          "を",
          "で"
        ],
        "a": 0,
        "why": "きれい es adjetivo de tipo な, aunque termine en el sonido i."
      },
      {
        "id": "adjectives-5",
        "q": "¿Qué significa しずかです (shizuka desu)?",
        "opts": [
          "Es tranquilo/a.",
          "No está rico.",
          "Me gusta la música.",
          "Fui ayer."
        ],
        "a": 0,
        "why": "しずか significa tranquilo; です cierra la frase de forma cortés."
      },
      {
        "id": "adjectives-6",
        "q": "Elige «Está rico» en estilo cortés.",
        "opts": [
          "おいしいです。",
          "おいしいだです。",
          "おいしくありませんでした。",
          "おいしいな。"
        ],
        "a": 0,
        "why": "Los adjetivos en い pueden ir directamente antes de です: oishii desu."
      },
      {
        "id": "adjectives-7",
        "q": "¿Qué tipo de palabra es すき (suki) en おんがくがすきです?",
        "opts": [
          "adjetivo de tipo な",
          "verbo en ます",
          "partícula de lugar",
          "pronombre personal"
        ],
        "a": 0,
        "why": "好き funciona como adjetivo de tipo な. No se conjuga como el verbo español gustar."
      },
      {
        "id": "adjectives-8",
        "q": "¿Qué significa おいしくないです (oishikunai desu)?",
        "opts": [
          "No está rico.",
          "Estaba rico.",
          "Está muy rico.",
          "¿Está rico?"
        ],
        "a": 0,
        "why": "おいしくない es el negativo de おいしい; です añade cortesía."
      }
    ]
  },
  {
    "id": "particles2",
    "title": "Partículas II: con quién, en qué y hasta dónde",
    "desc": "へ, と, から, まで y も en frases nuevas.",
    "notes": [
      "がっこうへいきます。Gakkou e ikimasu. = Voy a la escuela. へ se escribe he, pero como partícula se lee e; marca la dirección, como el に de destino que ya conoces.",
      "ともだちといきます。Tomodachi to ikimasu. = Voy con un amigo. と añade compañía: con alguien.",
      "バスでいきます。Basu de ikimasu. = Voy en autobús. で no solo marca el lugar de la acción: también el medio o instrumento.",
      "えきからうちまであるきます。Eki kara uchi made arukimasu. = Camino desde la estación hasta casa. から = desde · まで = hasta.",
      "わたしもいきます。Watashi mo ikimasu. = Yo también voy. も toma el lugar de は cuando añades la idea de «también»."
    ],
    "qs": [
      {
        "id": "particles2-0",
        "q": "Voy a la escuela: がっこう＿いきます。",
        "opts": [
          "へ",
          "を",
          "で",
          "と"
        ],
        "a": 0,
        "why": "へ (se lee e) marca la dirección del movimiento."
      },
      {
        "id": "particles2-1",
        "q": "Voy con un amigo: ともだち＿いきます。",
        "opts": [
          "と",
          "を",
          "に",
          "で"
        ],
        "a": 0,
        "why": "と indica compañía: tomodachi to ikimasu, voy con un amigo."
      },
      {
        "id": "particles2-2",
        "q": "Voy en autobús: バス＿いきます。",
        "opts": [
          "で",
          "を",
          "に",
          "と"
        ],
        "a": 0,
        "why": "Con un medio de transporte usamos で: basu de ikimasu."
      },
      {
        "id": "particles2-3",
        "q": "¿Cómo se lee la partícula へ en がっこうへ?",
        "opts": [
          "e",
          "he",
          "ha",
          "wa"
        ],
        "a": 0,
        "why": "Se escribe へ (he), pero como partícula se pronuncia e."
      },
      {
        "id": "particles2-4",
        "q": "Camino desde la estación hasta casa: えき＿＿うち＿＿あるきます。",
        "opts": [
          "から … まで",
          "まで … から",
          "に … で",
          "と … へ"
        ],
        "a": 0,
        "why": "から = desde · まで = hasta: eki kara uchi made."
      },
      {
        "id": "particles2-5",
        "q": "Yo también voy: わたし＿いきます。",
        "opts": [
          "も",
          "は",
          "を",
          "で"
        ],
        "a": 0,
        "why": "は valdría para «yo voy», pero el «también» pide も: watashi mo ikimasu."
      },
      {
        "id": "particles2-6",
        "q": "¿Qué marca と en ともだちとべんきょうします?",
        "opts": [
          "la compañía: con un amigo",
          "el lugar del estudio",
          "el objeto que estudias",
          "la hora"
        ],
        "a": 0,
        "why": "ともだちと = con un amigo. と une a la persona que acompaña."
      },
      {
        "id": "particles2-7",
        "q": "En にほんへでんしゃでいきます, ¿qué marca で?",
        "opts": [
          "el medio: en tren",
          "el destino",
          "la compañía",
          "el tiempo"
        ],
        "a": 0,
        "why": "へ marca el destino (Japón) y で el medio (tren)."
      },
      {
        "id": "particles2-8",
        "q": "¿Qué significa ともだちと (tomodachi to)?",
        "opts": [
          "con un amigo",
          "a un amigo",
          "un amigo también",
          "el amigo de"
        ],
        "a": 0,
        "why": "と detrás de una persona indica compañía: con ella."
      }
    ]
  },
  {
    "id": "questions2",
    "title": "Preguntar: quién, qué, cuándo y dónde",
    "desc": "だれ, なに, いつ, どこ y どう con か.",
    "notes": [
      "だれですか。Dare desu ka. = ¿Quién es? だれ = quién. Recuerda: か convierte la frase en pregunta.",
      "なにをたべますか。Nani o tabemasu ka. = ¿Qué comes? なに = qué. Delante de です cambia a なん: これはなんですか = ¿Qué es esto?",
      "どこにいきますか。Doko ni ikimasu ka. = ¿Adónde vas? どこ = dónde; con に pide un destino.",
      "いつにほんにいきますか。Itsu Nihon ni ikimasu ka. = ¿Cuándo vas a Japón? いつ = cuándo, y no lleva に.",
      "どうですか。Dou desu ka. = ¿Qué tal? どう pregunta cómo es o cómo va algo."
    ],
    "qs": [
      {
        "id": "questions2-0",
        "q": "¿Quién es?: ＿＿ですか。",
        "opts": [
          "だれ",
          "どこ",
          "いつ",
          "なに"
        ],
        "a": 0,
        "why": "だれ = quién: dare desu ka."
      },
      {
        "id": "questions2-1",
        "q": "¿Qué comes?: ＿＿をたべますか。",
        "opts": [
          "なに",
          "だれ",
          "どこ",
          "どう"
        ],
        "a": 0,
        "why": "なに = qué: nani o tabemasu ka."
      },
      {
        "id": "questions2-2",
        "q": "¿Adónde vas?: ＿＿にいきますか。",
        "opts": [
          "どこ",
          "いつ",
          "だれ",
          "なに"
        ],
        "a": 0,
        "why": "どこ = dónde; con に pregunta por el destino."
      },
      {
        "id": "questions2-3",
        "q": "¿Qué significa どうですか (dou desu ka)?",
        "opts": [
          "¿Qué tal?",
          "¿Quién es?",
          "¿Dónde está?",
          "¿Cuándo es?"
        ],
        "a": 0,
        "why": "どう pregunta cómo es o cómo va algo: ¿qué tal?"
      },
      {
        "id": "questions2-4",
        "q": "¿Qué significa これはなんですか (kore wa nan desu ka)?",
        "opts": [
          "¿Qué es esto?",
          "¿Quién es?",
          "¿Dónde está esto?",
          "¿Cuándo es?"
        ],
        "a": 0,
        "why": "これ = esto y なに se dice なん delante de です."
      },
      {
        "id": "questions2-5",
        "q": "¿Cuándo vas a Japón?: ＿＿にほんにいきますか。",
        "opts": [
          "いつ",
          "どこ",
          "どう",
          "だれ"
        ],
        "a": 0,
        "why": "いつ = cuándo: itsu Nihon ni ikimasu ka."
      },
      {
        "id": "questions2-6",
        "q": "¿Qué significa だれときますか (dare to kimasu ka)?",
        "opts": [
          "¿Con quién vienes?",
          "¿Cuándo vienes?",
          "¿Qué traes?",
          "¿Adónde vienes?"
        ],
        "a": 0,
        "why": "だれ = quién y と = con: con quién vienes."
      },
      {
        "id": "questions2-7",
        "q": "えきはどこですか。 (Eki wa doko desu ka.)",
        "opts": [
          "¿Dónde está la estación?",
          "¿Cuándo abre la estación?",
          "¿Qué es la estación?",
          "¿Quién está en la estación?"
        ],
        "a": 0,
        "why": "どこ = dónde: pregunta por el lugar de la estación."
      },
      {
        "id": "questions2-8",
        "q": "¿Lleva に la palabra いつ (cuándo)?",
        "opts": [
          "No: いついきますか",
          "Sí, siempre: いつに",
          "Solo con いきます",
          "Solo en pasado"
        ],
        "a": 0,
        "why": "«Cuándo» en general va sin に; las horas concretas, como しちじ, sí la llevan."
      }
    ]
  },
  {
    "id": "verbs2",
    "title": "La forma て: pide cosas y cuenta lo que pasa ahora",
    "desc": "〜てください y 〜ています con los verbos que ya conoces.",
    "notes": [
      "La forma て conecta el verbo con otras ideas. たべます → たべて tabete · のみます → のんで nonde · いきます → いって itte. Cada verbo la forma a su modo; se fija con la práctica.",
      "みてください。Mite kudasai. = Mira, por favor. 〜てください pide una acción con cortesía. みます mimasu = mirar / ver.",
      "よんでください。Yonde kudasai. = Léelo, por favor. Los verbos en 〜みます, como よみます, hacen la forma て en 〜んで.",
      "いまべんきょうしています。Ima benkyou shite imasu. = Estoy estudiando ahora. 〜ています describe una acción en curso. いま ima = ahora.",
      "Ya conoces ねこがいます: います habla de personas y animales. Para cosas se usa あります arimasu: ほんがあります = hay un libro."
    ],
    "qs": [
      {
        "id": "verbs2-0",
        "q": "«Mira, por favor»: みて＿＿。",
        "opts": [
          "ください",
          "ます",
          "ました",
          "ません"
        ],
        "a": 0,
        "why": "〜てください pide una acción con cortesía: mite kudasai."
      },
      {
        "id": "verbs2-1",
        "q": "Forma て de たべます (tabemasu).",
        "opts": [
          "たべて",
          "たべって",
          "たべきて",
          "たべんで"
        ],
        "a": 0,
        "why": "たべます → たべて tabete."
      },
      {
        "id": "verbs2-2",
        "q": "¿Qué significa べんきょうしています (benkyou shite imasu)?",
        "opts": [
          "está estudiando (ahora)",
          "estudió",
          "no estudia",
          "estudiará"
        ],
        "a": 0,
        "why": "〜ています describe una acción en curso."
      },
      {
        "id": "verbs2-3",
        "q": "Forma て de のみます (nomimasu).",
        "opts": [
          "のんで",
          "のみて",
          "のって",
          "のめて"
        ],
        "a": 0,
        "why": "Los verbos en 〜みます la forman en 〜んで: nonde."
      },
      {
        "id": "verbs2-4",
        "q": "Estoy leyendo ahora: いまほんをよんで＿＿。",
        "opts": [
          "います",
          "です",
          "ます",
          "ください"
        ],
        "a": 0,
        "why": "よんでいます = estoy leyendo. いま añade «ahora»."
      },
      {
        "id": "verbs2-5",
        "q": "¿Qué pides con きいてください (kiite kudasai)?",
        "opts": [
          "que escuche",
          "que hable",
          "que lea",
          "que escriba"
        ],
        "a": 0,
        "why": "ききます kikimasu = escuchar; su forma て es きいて."
      },
      {
        "id": "verbs2-6",
        "q": "Elige «hay un libro» (una cosa).",
        "opts": [
          "ほんがあります",
          "ほんがいます",
          "ほんですか",
          "ほんをよみます"
        ],
        "a": 0,
        "why": "あります para cosas; います para personas y animales."
      },
      {
        "id": "verbs2-7",
        "q": "¿Qué significa まってください (matte kudasai)?",
        "opts": [
          "espere, por favor",
          "venga, por favor",
          "mire, por favor",
          "coma, por favor"
        ],
        "a": 0,
        "why": "まちます machimasu = esperar; forma て: まって."
      },
      {
        "id": "verbs2-8",
        "q": "Hay un gato: ねこが＿＿。",
        "opts": [
          "います",
          "あります",
          "です",
          "みます"
        ],
        "a": 0,
        "why": "Los animales usan います: neko ga imasu."
      }
    ]
  },
  {
    "id": "adjectives2",
    "title": "Adjetivos II: ayer fue, no es, muy",
    "desc": "Pasado y negativo de los dos tipos, y matices con とても.",
    "notes": [
      "Más adjetivos en い: あつい atsui = caliente · つめたい tsumetai = frío (al tacto) · たかい takai = caro, alto · おもしろい omoshiroi = interesante, divertido.",
      "El pasado cambia la い final por かった: あつかった atsukatta = hacía calor / estaba caliente. El pasado negativo es くなかった: おいしくなかった oishikunakatta = no estaba rico.",
      "Los adjetivos en な usan でした para el pasado: しずかでした shizuka deshita = era tranquilo. Su pasado negativo cortés: しずかではありませんでした.",
      "とても totemo = muy · すこし sukoshi = un poco. Van delante del adjetivo: とてもおいしい totemo oishii = muy rico.",
      "すきではありません suki dewa arimasen = no me gusta. すき es de tipo な, así que niega con ではありません."
    ],
    "qs": [
      {
        "id": "adjectives2-0",
        "q": "¿Qué significa あつい (atsui)?",
        "opts": [
          "caliente",
          "frío",
          "caro",
          "divertido"
        ],
        "a": 0,
        "why": "あつい = caliente (clima, comida, bebida)."
      },
      {
        "id": "adjectives2-1",
        "q": "Pasado de あつい (atsui).",
        "opts": [
          "あつかった",
          "あついでした",
          "あつくない",
          "あついな"
        ],
        "a": 0,
        "why": "La い final pasa a かった: atsukatta."
      },
      {
        "id": "adjectives2-2",
        "q": "Pasado negativo de おいしい (oishii).",
        "opts": [
          "おいしくなかった",
          "おいしかった",
          "おいしくない",
          "おいしいでした"
        ],
        "a": 0,
        "why": "El pasado negativo es くなかった: oishikunakatta."
      },
      {
        "id": "adjectives2-3",
        "q": "«Era tranquilo»: しずか＿＿。",
        "opts": [
          "でした",
          "かった",
          "くない",
          "ではありません"
        ],
        "a": 0,
        "why": "Los adjetivos en な usan でした: shizuka deshita."
      },
      {
        "id": "adjectives2-4",
        "q": "Pasado negativo cortés de しずか (shizuka).",
        "opts": [
          "しずかではありませんでした",
          "しずかでした",
          "しずかくなかった",
          "しずかなでした"
        ],
        "a": 0,
        "why": "Tipo な: ではありませんでした. (Forma coloquial: じゃなかった.)"
      },
      {
        "id": "adjectives2-5",
        "q": "«No me gusta»: すき＿＿。",
        "opts": [
          "ではありません",
          "くない",
          "かった",
          "でした"
        ],
        "a": 0,
        "why": "すき es de tipo な y niega con ではありません."
      },
      {
        "id": "adjectives2-6",
        "q": "¿Qué significa とてもおいしい (totemo oishii)?",
        "opts": [
          "muy rico",
          "un poco rico",
          "no está rico",
          "estaba rico"
        ],
        "a": 0,
        "why": "とても = muy; va delante del adjetivo."
      },
      {
        "id": "adjectives2-7",
        "q": "¿Qué significa たかい (takai)?",
        "opts": [
          "caro, alto",
          "barato",
          "frío",
          "tranquilo"
        ],
        "a": 0,
        "why": "たかい cubre dos ideas: caro y alto."
      },
      {
        "id": "adjectives2-8",
        "q": "«El libro no era interesante»: ほんはおもしろ＿＿。",
        "opts": [
          "くなかった",
          "いでした",
          "かった",
          "ではありません"
        ],
        "a": 0,
        "why": "おもしろい es de tipo い: pasado negativo くなかった."
      }
    ]
  },
  {
    "id": "time2",
    "title": "Números y horas: decir cuándo",
    "desc": "Números del 1 al 10, 〜じ y los días alrededor de hoy.",
    "notes": [
      "いち ichi 1 · に ni 2 · さん san 3 · よん yon 4 · ご go 5 · ろく roku 6 · なな nana 7 · はち hachi 8 · きゅう kyuu 9 · じゅう juu 10. (4 también se dice し shi y 7 también しち shichi.)",
      "Para decir la hora añade じ: いちじ ichiji = la una · しちじ shichiji = las siete. Ya viste しちじにおきます: con una hora concreta usas に.",
      "きのう kinou = ayer · きょう kyou = hoy · あした ashita = mañana · あさって asatte = pasado mañana. Estas palabras van sin に.",
      "まいにち mainichi = cada día: まいにちべんきょうします mainichi benkyou shimasu = estudio cada día."
    ],
    "qs": [
      {
        "id": "time2-0",
        "q": "¿Qué número es さん (san)?",
        "opts": [
          "3",
          "5",
          "8",
          "10"
        ],
        "a": 0,
        "why": "さん = 3."
      },
      {
        "id": "time2-1",
        "q": "¿Qué número es じゅう (juu)?",
        "opts": [
          "10",
          "2",
          "7",
          "4"
        ],
        "a": 0,
        "why": "じゅう = 10."
      },
      {
        "id": "time2-2",
        "q": "Las siete: ＿＿じ。",
        "opts": [
          "しち",
          "いち",
          "ご",
          "はち"
        ],
        "a": 0,
        "why": "しちじ shichiji = las siete, como en しちじにおきます."
      },
      {
        "id": "time2-3",
        "q": "¿Qué significa きのう (kinou)?",
        "opts": [
          "ayer",
          "hoy",
          "mañana",
          "cada día"
        ],
        "a": 0,
        "why": "きのう = ayer."
      },
      {
        "id": "time2-4",
        "q": "«Pasado mañana»:",
        "opts": [
          "あさって",
          "あした",
          "きのう",
          "まいにち"
        ],
        "a": 0,
        "why": "あさって asatte = pasado mañana; あした es solo mañana."
      },
      {
        "id": "time2-5",
        "q": "Estudio cada día: ＿＿べんきょうします。",
        "opts": [
          "まいにち",
          "きのう",
          "いま",
          "あした"
        ],
        "a": 0,
        "why": "まいにち mainichi = cada día."
      },
      {
        "id": "time2-6",
        "q": "¿Qué número es なな (nana)?",
        "opts": [
          "7",
          "3",
          "9",
          "5"
        ],
        "a": 0,
        "why": "なな = 7 (también se dice しち)."
      },
      {
        "id": "time2-7",
        "q": "Me levanto a la una: ＿＿におきます。",
        "opts": [
          "いちじ",
          "いち",
          "きょう",
          "まいにち"
        ],
        "a": 0,
        "why": "いちじ = la una; la hora concreta lleva に."
      },
      {
        "id": "time2-8",
        "q": "Elige «Ayer estudié».",
        "opts": [
          "きのうべんきょうしました",
          "きのうべんきょうします",
          "あしたべんきょうします",
          "まいにちべんきょうしています"
        ],
        "a": 0,
        "why": "きのう = ayer y しました es pasado: kinou benkyou shimashita."
      }
    ]
  },
  {
    "id": "kanji1",
    "title": "Kanji I: primeros ideogramas",
    "desc": "Números y palabras que ya conoces, escritos en kanji.",
    "notes": [
      "Un kanji es un ideograma con significado propio. Números: 一 1 · 二 2 · 三 3 · 四 4 · 五 5. Fíjate: uno, dos y tres trazos horizontales.",
      "六 6 · 七 7 · 八 8 · 九 9 · 十 10. 十 dibuja una cruz.",
      "日 = sol, día: 今日 (きょう, hoy) lleva 日. 人 = persona: 日本人 (にほんじん) = persona japonesa.",
      "山 = montaña (やま) · 川 = río (かわ). Nacen como dibujos de lo que nombran: picos y corrientes de agua.",
      "本 = libro (ほん). También está en 日本 (にほん, Japón): literalmente «origen del sol». 口 = boca (くち)."
    ],
    "qs": [
      {
        "id": "kanji1-0",
        "q": "¿Qué número es 三?",
        "opts": [
          "3",
          "2",
          "5",
          "10"
        ],
        "a": 0,
        "why": "三 son tres trazos: el número 3."
      },
      {
        "id": "kanji1-1",
        "q": "¿Qué número es 十?",
        "opts": [
          "10",
          "7",
          "1",
          "4"
        ],
        "a": 0,
        "why": "十, la cruz, es 10."
      },
      {
        "id": "kanji1-2",
        "q": "¿Qué significa 山 (やま)?",
        "opts": [
          "montaña",
          "río",
          "persona",
          "libro"
        ],
        "a": 0,
        "why": "山 dibuja picos: montaña."
      },
      {
        "id": "kanji1-3",
        "q": "¿Qué significa 川 (かわ)?",
        "opts": [
          "río",
          "montaña",
          "día",
          "boca"
        ],
        "a": 0,
        "why": "川 son corrientes de agua: río."
      },
      {
        "id": "kanji1-4",
        "q": "日本人 (にほんじん) significa:",
        "opts": [
          "persona japonesa",
          "libro japonés",
          "montaña de Japón",
          "sol de Japón"
        ],
        "a": 0,
        "why": "日本 = Japón y 人 = persona: nihonjin."
      },
      {
        "id": "kanji1-5",
        "q": "¿Qué kanji es «libro» (ほん)?",
        "opts": [
          "本",
          "日",
          "口",
          "十"
        ],
        "a": 0,
        "why": "本 = libro; también la raíz de 日本."
      },
      {
        "id": "kanji1-6",
        "q": "¿Qué número es 七?",
        "opts": [
          "7",
          "9",
          "2",
          "6"
        ],
        "a": 0,
        "why": "七 = 7."
      },
      {
        "id": "kanji1-7",
        "q": "¿Qué aporta 日 a 今日 (きょう, hoy)?",
        "opts": [
          "la idea de día (también es el sol)",
          "la idea de boca",
          "el número diez",
          "la idea de río"
        ],
        "a": 0,
        "why": "日 significa sol y día; 今日 es «este día»."
      },
      {
        "id": "kanji1-8",
        "q": "日本 se lee:",
        "opts": [
          "にほん",
          "やま",
          "かわ",
          "ほん"
        ],
        "a": 0,
        "why": "日 + 本 = にほん, Japón: «origen del sol»."
      }
    ]
  },
  {
    "id": "verbs3",
    "unidad": 2,
    "title": "Forma て II: encadena acciones y pide permiso",
    "desc": "〜て、〜て para contar varias acciones y 〜てもいい para los permisos.",
    "notes": [
      "Para contar varias acciones seguidas, une los verbos con la forma て: あさごはんをたべて、がっこうへいきます。Asagohan o tabete, gakkou e ikimasu. = Desayuno y voy a clase.",
      "はいってもいいですか。Haitte mo ii desu ka. = ¿Puedo entrar? 〜てもいいですか pide permiso. はいります hairimasu = entrar.",
      "ここでしゃしんをとってはいけません。Koko de shashin o totte wa ikemasen. = Aquí no se pueden sacar fotos. 〜てはいけません prohíbe. しゃしん shashin = foto.",
      "Respuesta corta al permiso: はい、どうぞ (sí, adelante) o すみません、ちょっと… (lo siento, mejor que no). どうぞ douzo = adelante.",
      "La forma て de los verbos en 〜ぎます es 〜いで: およぎます → およいで (oyoide)."
    ],
    "qs": [
      {
        "id": "verbs3-0",
        "q": "«Desayuno y voy a clase»: あさごはんをたべて、がっこうへ＿＿。",
        "opts": [
          "いきます",
          "いきて",
          "いって",
          "いきました"
        ],
        "a": 0,
        "why": "La forma て enlaza y la frase termina en presente: ikimasu."
      },
      {
        "id": "verbs3-1",
        "q": "¿Qué pide ここにすわってもいいですか?",
        "opts": [
          "permiso para sentarse aquí",
          "que te sientes",
          "prohibir sentarse",
          "contar que alguien se sienta"
        ],
        "a": 0,
        "why": "〜てもいいですか pide permiso: ¿puedo sentarme aquí?"
      },
      {
        "id": "verbs3-2",
        "q": "«No se puede fumar aquí»: ここでたばこをすっては＿＿。",
        "opts": [
          "いけません",
          "いいです",
          "ほしいです",
          "かまいません"
        ],
        "a": 0,
        "why": "〜てはいけません prohíbe."
      },
      {
        "id": "verbs3-3",
        "q": "Forma て de かえります (kaerimasu, volver).",
        "opts": [
          "かえって",
          "かえんで",
          "かえきて",
          "かえて"
        ],
        "a": 0,
        "why": "かえります → かえって kaette."
      },
      {
        "id": "verbs3-4",
        "q": "«¿Puedo usar el móvil?»: けいたいをつかっても＿＿ですか。",
        "opts": [
          "いい",
          "わるい",
          "ほしい",
          "つよい"
        ],
        "a": 0,
        "why": "〜てもいいですか = ¿puedo…?"
      },
      {
        "id": "verbs3-5",
        "q": "Une las acciones: あしたえいがを＿＿、かいものをします。",
        "opts": [
          "みて",
          "みます",
          "みた",
          "みる"
        ],
        "a": 0,
        "why": "La primera acción va en forma て: mite."
      },
      {
        "id": "verbs3-6",
        "q": "しゃしんをとります significa…",
        "opts": [
          "sacar fotos",
          "ver fotos",
          "comprar fotos",
          "borrar fotos"
        ],
        "a": 0,
        "why": "とります torimasu = tomar/sacar (fotos)."
      },
      {
        "id": "verbs3-7",
        "q": "Respuesta afirmativa a 〜てもいいですか:",
        "opts": [
          "はい、どうぞ",
          "いけません",
          "だめです",
          "ざんねんです"
        ],
        "a": 0,
        "why": "はい、どうぞ = sí, adelante."
      },
      {
        "id": "verbs3-8",
        "q": "Forma て de およぎます (oyogimasu, nadar).",
        "opts": [
          "およいで",
          "およぎで",
          "およって",
          "およげて"
        ],
        "a": 0,
        "why": "Los verbos en 〜ぎます hacen 〜いで: oyoide."
      }
    ]
  },
  {
    "id": "compare",
    "unidad": 2,
    "title": "Comparar: más que, el que más",
    "desc": "より・のほうが・いちばん para elegir y comparar.",
    "notes": [
      "コーヒーよりおちゃのほうがすきです。Koohii yori ocha no hou ga suki desu. = Me gusta más el té que el café. より yori = «que» en comparaciones; のほうが marca lo preferido.",
      "りんごとみかんと、どちらがおいしいですか。= ¿Cuál está más rico, la manzana o la mandarina? どちら dochira = cuál de los dos. Se responde con 〜のほうが.",
      "さかながいちばんすきです。Sakana ga ichiban suki desu. = El pescado es lo que más me gusta. いちばん ichiban = el número uno, lo más.",
      "このみせはやすいです。でも、あのみせのほうがやすいです。= Esta tienda es barata, pero aquella es más barata. でも demo = pero. やすい yasui = barato; たかい takai = caro/alto."
    ],
    "qs": [
      {
        "id": "compare-0",
        "q": "«Me gusta más el té que el café»: コーヒー＿＿おちゃのほうがすきです。",
        "opts": [
          "より",
          "から",
          "まで",
          "だけ"
        ],
        "a": 0,
        "why": "より marca el término de la comparación."
      },
      {
        "id": "compare-1",
        "q": "¿Qué pregunta どちらがすきですか?",
        "opts": [
          "cuál de los dos te gusta",
          "cuántos te gustan",
          "cuándo te gusta",
          "quién te gusta"
        ],
        "a": 0,
        "why": "どちら dochira = cuál (de dos opciones)."
      },
      {
        "id": "compare-2",
        "q": "«El pescado es lo que más me gusta»: さかなが＿＿すきです。",
        "opts": [
          "いちばん",
          "より",
          "だけ",
          "しか"
        ],
        "a": 0,
        "why": "いちばん ichiban = lo que más."
      },
      {
        "id": "compare-3",
        "q": "¿Cómo se dice «pero» para unir frases?",
        "opts": [
          "でも",
          "だから",
          "それから",
          "たぶん"
        ],
        "a": 0,
        "why": "でも demo = pero."
      },
      {
        "id": "compare-4",
        "q": "バスとでんしゃと、どちらがはやいですか。Respuesta: el tren es más rápido.",
        "opts": [
          "でんしゃのほうがはやいです",
          "でんしゃよりはやいです",
          "バスがでんしゃです",
          "はやいのででんしゃです"
        ],
        "a": 0,
        "why": "Se responde Xのほうが + adjetivo."
      },
      {
        "id": "compare-5",
        "q": "より yori significa…",
        "opts": [
          "«que» (en comparaciones)",
          "«más o menos»",
          "«también»",
          "«desde»"
        ],
        "a": 0,
        "why": "AよりB = B más que A."
      },
      {
        "id": "compare-6",
        "q": "«De las frutas, ¿cuál te gusta más?»: くだものの中で、＿＿がいちばんすきですか。",
        "opts": [
          "なに",
          "だれ",
          "いつ",
          "どこ"
        ],
        "a": 0,
        "why": "なに nani = qué; con いちばん pide el favorito."
      },
      {
        "id": "compare-7",
        "q": "Este coche es más caro que aquel: このくるまはあのくるま＿＿たかいです。",
        "opts": [
          "より",
          "のほう",
          "だけ",
          "しか"
        ],
        "a": 0,
        "why": "Basta より con el primer término."
      },
      {
        "id": "compare-8",
        "q": "¿Qué es やすい (yasui)?",
        "opts": [
          "barato",
          "caro",
          "grande",
          "pequeño"
        ],
        "a": 0,
        "why": "やすい = barato; su contrario es たかい."
      }
    ]
  },
  {
    "id": "particles3",
    "unidad": 2,
    "title": "Partículas III: también, solo, más o menos",
    "desc": "も・だけ・しか・ぐらい para matizar cantidades.",
    "notes": [
      "わたしもいきます。Watashi mo ikimasu. = Yo también voy. も mo = también.",
      "まいにちじゅっぷんだけべんきょうします。= Estudio solo diez minutos al día. だけ dake = solo, sin más (neutro).",
      "じゅっぷんしかべんきょうしません。= No estudio más que diez minutos (y me sabe a poco). しか + verbo negativo = solo; suena a escasez.",
      "えきまでじゅっぷんぐらいかかります。= Tardo unos diez minutos hasta la estación. ぐらい / くらい = aproximadamente. かかります kakarimasu = tardar, costar."
    ],
    "qs": [
      {
        "id": "particles3-0",
        "q": "«Yo también voy»: わたし＿＿いきます。",
        "opts": [
          "も",
          "は",
          "が",
          "を"
        ],
        "a": 0,
        "why": "も mo = también."
      },
      {
        "id": "particles3-1",
        "q": "Diferencia entre だけ y しか:",
        "opts": [
          "しか va con verbo negativo y suena a «poco»",
          "son idénticas",
          "だけ va con negativo",
          "しか solo vale para dinero"
        ],
        "a": 0,
        "why": "しか + negativo; だけ + afirmativo."
      },
      {
        "id": "particles3-2",
        "q": "«Estudio solo diez minutos» (neutro): じゅっぷん＿＿べんきょうします。",
        "opts": [
          "だけ",
          "しか",
          "も",
          "ぐらい"
        ],
        "a": 0,
        "why": "だけ + verbo afirmativo."
      },
      {
        "id": "particles3-3",
        "q": "«Tardo unos 30 minutos»: さんじゅっぷん＿＿かかります。",
        "opts": [
          "ぐらい",
          "より",
          "しか",
          "だけは"
        ],
        "a": 0,
        "why": "ぐらい (くらい) = aproximadamente."
      },
      {
        "id": "particles3-4",
        "q": "¿Qué matiza ぎゅうにゅうしかのみません?",
        "opts": [
          "que solo bebe leche (y le parece poco)",
          "que bebe mucha leche",
          "que también bebe leche",
          "que no bebe nada de leche"
        ],
        "a": 0,
        "why": "しか＋ません = no… más que; con matiz de escasez."
      },
      {
        "id": "particles3-5",
        "q": "«También veo películas»: えいが＿＿みます。",
        "opts": [
          "も",
          "だけ",
          "しか",
          "ぐらい"
        ],
        "a": 0,
        "why": "も = también."
      },
      {
        "id": "particles3-6",
        "q": "かかります (kakarimasu) significa…",
        "opts": [
          "tardar / costar (tiempo o dinero)",
          "caminar",
          "comprar",
          "esperar"
        ],
        "a": 0,
        "why": "時間がかかります = llevar tiempo."
      },
      {
        "id": "particles3-7",
        "q": "«No hablo más que japonés»: にほんご＿＿はなしません。",
        "opts": [
          "しか",
          "だけ",
          "も",
          "ぐらい"
        ],
        "a": 0,
        "why": "しか + negativo."
      },
      {
        "id": "particles3-8",
        "q": "ひとりだけきました。= Vino…",
        "opts": [
          "solo una persona",
          "una persona más",
          "casi una persona",
          "nadie"
        ],
        "a": 0,
        "why": "だけ + afirmativo: una persona solamente."
      }
    ]
  },
  {
    "id": "kanji2",
    "unidad": 2,
    "title": "Kanji II: personas, tiempo y números",
    "desc": "人・日・曜日・数字 y 円 en frases de verdad.",
    "notes": [
      "人 hito = persona. 日本人 nihonjin = persona japonesa. 〜人 se lee じん para nacionalidades. 二人 ふたり = dos personas (lectura especial).",
      "日 = sol y día. 今日 きょう = hoy, 明日 あした = mañana, 昨日 きのう = ayer. 毎日 まいにち = cada día; 毎週 まいしゅう = cada semana.",
      "Los días de la semana: 月曜日 getsuyoubi (lunes), 火曜日 kayoubi, 水曜日 suiyoubi, 木曜日 mokuyoubi, 金曜日 kinyoubi (viernes), 土曜日 doyoubi, 日曜日 nichiyoubi.",
      "一 二 三 四 五 = 1 a 5. 円 en = yen. 時 ji = horas en punto: 三時 さんじ = las tres. 分 fun/pun = minutos."
    ],
    "qs": [
      {
        "id": "kanji2-0",
        "q": "¿Qué significa 人 (hito)?",
        "opts": [
          "persona",
          "día",
          "casa",
          "agua"
        ],
        "a": 0,
        "why": "人 = persona."
      },
      {
        "id": "kanji2-1",
        "q": "¿Cómo se lee 今日?",
        "opts": [
          "きょう",
          "あした",
          "きのう",
          "まいにち"
        ],
        "a": 0,
        "why": "今日 きょう = hoy."
      },
      {
        "id": "kanji2-2",
        "q": "日本人 nihonjin es…",
        "opts": [
          "una persona japonesa",
          "el idioma japonés",
          "Japón",
          "comida japonesa"
        ],
        "a": 0,
        "why": "日本 + 人 = persona de Japón."
      },
      {
        "id": "kanji2-3",
        "q": "¿Qué día es 金曜日?",
        "opts": [
          "viernes",
          "lunes",
          "sábado",
          "domingo"
        ],
        "a": 0,
        "why": "金曜日 kinyoubi = viernes."
      },
      {
        "id": "kanji2-4",
        "q": "¿Qué significa 円?",
        "opts": [
          "yen (la moneda)",
          "hora",
          "minuto",
          "tienda"
        ],
        "a": 0,
        "why": "100円 = cien yenes."
      },
      {
        "id": "kanji2-5",
        "q": "三時 さんじ son las…",
        "opts": [
          "tres en punto",
          "tres y media",
          "trece",
          "del día tres"
        ],
        "a": 0,
        "why": "〜時 じ = hora en punto."
      },
      {
        "id": "kanji2-6",
        "q": "¿Cómo se lee 明日?",
        "opts": [
          "あした",
          "きのう",
          "きょう",
          "あさ"
        ],
        "a": 0,
        "why": "明日 あした = mañana."
      },
      {
        "id": "kanji2-7",
        "q": "毎週 まいしゅう significa…",
        "opts": [
          "cada semana",
          "cada día",
          "cada mes",
          "cada año"
        ],
        "a": 0,
        "why": "毎 mai- = cada; 週 shuu = semana."
      },
      {
        "id": "kanji2-8",
        "q": "二人 ふたり son…",
        "opts": [
          "dos personas",
          "dos cosas",
          "personas mayores",
          "amigos"
        ],
        "a": 0,
        "why": "二人 = dos personas, lectura especial ふたり."
      }
    ]
  },
  {
    "id": "verbs4",
    "unidad": 3,
    "title": "Lo que quieres hacer: 〜たい",
    "desc": "Expresa tus deseos y pregunta los de los demás.",
    "notes": [
      "にほんへいきたいです。Nihon e ikitai desu. = Quiero ir a Japón. Cambia 〜ます por 〜たいです para contar un deseo propio.",
      "Para «no quiero»: 〜たくないです. ねたくないです = no quiero dormirme. ねます nemasu = dormir.",
      "El deseo de otra persona se cuenta con 〜たがっています: 弟はアイスをたべたがっています = mi hermano pequeño quiere comer helado (se le nota).",
      "あしたひまですか。えいがをみたいです。= ¿Estás libre mañana? Quiero ver una peli. ひま hima = tiempo libre."
    ],
    "qs": [
      {
        "id": "verbs4-0",
        "q": "«Quiero ir a Japón»: にほんへ＿＿。",
        "opts": [
          "いきたいです",
          "いきますたい",
          "いったいです",
          "いきたです"
        ],
        "a": 0,
        "why": "〜ます → 〜たいです: ikitai desu."
      },
      {
        "id": "verbs4-1",
        "q": "¿Qué significa たべたくないです?",
        "opts": [
          "no quiero comer",
          "quiero comer",
          "no puedo comer",
          "ya comí"
        ],
        "a": 0,
        "why": "〜たくない = no querer."
      },
      {
        "id": "verbs4-2",
        "q": "«¿Quieres ver una peli?»: えいがを＿＿ですか。",
        "opts": [
          "みたい",
          "みます",
          "みて",
          "みた"
        ],
        "a": 0,
        "why": "みたいですか pregunta un deseo."
      },
      {
        "id": "verbs4-3",
        "q": "あした＿＿ですか。= ¿Estás libre mañana?",
        "opts": [
          "ひま",
          "げんき",
          "ゆうめい",
          "べんり"
        ],
        "a": 0,
        "why": "ひま hima = libre (de tiempo)."
      },
      {
        "id": "verbs4-4",
        "q": "Forma 〜たい de のみます.",
        "opts": [
          "のみたい",
          "のむたい",
          "のんたい",
          "のみますたい"
        ],
        "a": 0,
        "why": "Quita ます y añade たい: nomitai."
      },
      {
        "id": "verbs4-5",
        "q": "Mi hermano quiere comer helado (se nota): 弟はアイスをたべた＿＿います。",
        "opts": [
          "がって",
          "くなって",
          "いで",
          "くて"
        ],
        "a": 0,
        "why": "〜たがっています describe el deseo visible de otra persona."
      },
      {
        "id": "verbs4-6",
        "q": "¿Cuál NO expresa un deseo propio?",
        "opts": [
          "たべたがっています",
          "いきたいです",
          "みたいです",
          "かいたいです"
        ],
        "a": 0,
        "why": "〜たがっています habla del deseo de otro."
      },
      {
        "id": "verbs4-7",
        "q": "«Quiero descansar un poco»: すこし＿＿です。",
        "opts": [
          "やすみたい",
          "やすみます",
          "やすんで",
          "やすんだ"
        ],
        "a": 0,
        "why": "やすみます → やすみたい = quiero descansar."
      },
      {
        "id": "verbs4-8",
        "q": "買いたい かいたいです significa…",
        "opts": [
          "quiero comprar",
          "quiero vender",
          "quiero comer",
          "quiero ir"
        ],
        "a": 0,
        "why": "かいます kaimasu = comprar."
      }
    ]
  },
  {
    "id": "experience",
    "unidad": 3,
    "title": "Experiencias: 〜ことがある y listas con 〜たり",
    "desc": "Cuenta lo que has hecho alguna vez y da ejemplos de acciones.",
    "notes": [
      "にほんへいったことがあります。= He estado en Japón (alguna vez). Pasado simple 〜た + ことがあります = tener la experiencia de algo.",
      "El pasado simple corto: いきます → いった itta · たべます → たべた tabeta · のみます → のんだ nonda.",
      "やすみの日は、ほんをよんだり、おんがくをきいたりします。= Los días libres leo, escucho música, cosas así. 〜たり〜たりします enumera acciones de ejemplo, sin cerrar la lista.",
      "Negativo de la experiencia: いったことがありません = no he ido nunca."
    ],
    "qs": [
      {
        "id": "experience-0",
        "q": "«He estado en Japón (alguna vez)):».",
        "opts": [
          "にほんへいったことがあります",
          "にほんへいきたいです",
          "にほんへいってはいけません",
          "にほんへいきません"
        ],
        "a": 0,
        "why": "〜たことがあります = experiencia."
      },
      {
        "id": "experience-1",
        "q": "Pasado simple (corto) de たべます.",
        "opts": [
          "たべた",
          "たべて",
          "たべった",
          "たべだ"
        ],
        "a": 0,
        "why": "たべました → たべた."
      },
      {
        "id": "experience-2",
        "q": "«No he ido nunca»: いったことが＿＿。",
        "opts": [
          "ありません",
          "あります",
          "いけません",
          "ほしいです"
        ],
        "a": 0,
        "why": "La negación va en あります."
      },
      {
        "id": "experience-3",
        "q": "¿Qué expresa 〜たり〜たりします?",
        "opts": [
          "una lista de acciones de ejemplo",
          "una acción obligatoria",
          "una prohibición",
          "una sola acción concreta"
        ],
        "a": 0,
        "why": "Enumera acciones sin agotar la lista."
      },
      {
        "id": "experience-4",
        "q": "«Los fines de semana veo pelis y cosas así»: しゅうまつはえいがを＿＿します。",
        "opts": [
          "みたり",
          "みて",
          "みたい",
          "みる"
        ],
        "a": 0,
        "why": "みたり…します."
      },
      {
        "id": "experience-5",
        "q": "Pasado corto de のみます.",
        "opts": [
          "のんだ",
          "のみた",
          "のって",
          "のめた"
        ],
        "a": 0,
        "why": "のみました → のんだ nonda."
      },
      {
        "id": "experience-6",
        "q": "〜ことがあります se construye con…",
        "opts": [
          "el pasado simple 〜た",
          "el presente 〜ます",
          "la forma て",
          "el diccionario + まえ"
        ],
        "a": 0,
        "why": "いったことがあります."
      },
      {
        "id": "experience-7",
        "q": "«¿Has comido sushi?»: すしをたべたことがありますか。Respuesta afirmativa:",
        "opts": [
          "はい、あります",
          "はい、たべます",
          "すしです",
          "はい、いった"
        ],
        "a": 0,
        "why": "Se responde con あります."
      },
      {
        "id": "experience-8",
        "q": "Forma たり de ききます (escuchar).",
        "opts": [
          "きいたり",
          "ききたり",
          "きいてり",
          "ききった"
        ],
        "a": 0,
        "why": "ききました → きいた → きいたり."
      }
    ]
  },
  {
    "id": "reasons",
    "unidad": 3,
    "title": "Dar razones: 〜から・〜ので",
    "desc": "Explica el porqué de las cosas con naturalidad.",
    "notes": [
      "あついですから、まどをあけます。Atsui desu kara, mado o akemasu. = Como hace calor, abro la ventana. から kara da la razón, directo y común.",
      "〜ので suena más suave y formal: でんしゃがおくれましたので = como el tren se retrasó… おくれます okuremasu = retrasarse.",
      "Con sustantivo o な-adjetivo: あめですから / あめなので = porque llueve. しずかですから / しずかなので = porque es tranquilo.",
      "Para preguntar la razón: どうしてですか = ¿por qué? Se responde con 〜からです o 〜んです."
    ],
    "qs": [
      {
        "id": "reasons-0",
        "q": "«Como hace calor, abro la ventana»: あついです＿＿、まどをあけます。",
        "opts": [
          "から",
          "まで",
          "より",
          "だけ"
        ],
        "a": 0,
        "why": "から da la razón."
      },
      {
        "id": "reasons-1",
        "q": "¿Cuál suena más suave y formal?",
        "opts": [
          "ので",
          "から",
          "でも",
          "ぜんぜん"
        ],
        "a": 0,
        "why": "ので es más cortés en contextos formales."
      },
      {
        "id": "reasons-2",
        "q": "«Porque llueve» (sustantivo): あめ＿＿から…",
        "opts": [
          "です",
          "な",
          "より",
          "ぐらい"
        ],
        "a": 0,
        "why": "Sustantivo + ですから / だから."
      },
      {
        "id": "reasons-3",
        "q": "¿Cómo preguntas «¿por qué?»?",
        "opts": [
          "どうしてですか",
          "どこですか",
          "いつですか",
          "だれですか"
        ],
        "a": 0,
        "why": "どうして doushite = por qué."
      },
      {
        "id": "reasons-4",
        "q": "«Como el tren se retrasó»: でんしゃがおくれました＿＿…",
        "opts": [
          "ので",
          "より",
          "だけ",
          "ぐらい"
        ],
        "a": 0,
        "why": "ので va tras la frase completa."
      },
      {
        "id": "reasons-5",
        "q": "«Porque es tranquilo» (な-adjetivo): しずか＿＿ので。",
        "opts": [
          "な",
          "に",
          "の",
          "と"
        ],
        "a": 0,
        "why": "な-adjetivo + なので."
      },
      {
        "id": "reasons-6",
        "q": "まどをあけます significa…",
        "opts": [
          "abro la ventana",
          "cierro la puerta",
          "abro la puerta",
          "limpio la ventana"
        ],
        "a": 0,
        "why": "あけます akemasu = abrir; まど mado = ventana."
      },
      {
        "id": "reasons-7",
        "q": "Responde a «¿por qué no comes?»: おなかがいっぱいです＿＿。",
        "opts": [
          "から",
          "でも",
          "より",
          "しか"
        ],
        "a": 0,
        "why": "〜から al final da la razón."
      },
      {
        "id": "reasons-8",
        "q": "おくれます (okuremasu) significa…",
        "opts": [
          "retrasarse",
          "adelantarse",
          "pararse",
          "subirse"
        ],
        "a": 0,
        "why": "でんしゃがおくれました = el tren se retrasó."
      }
    ]
  },
  {
    "id": "kanji3",
    "unidad": 3,
    "title": "Kanji III: lugares y acciones",
    "desc": "山・川・海・駅・店 y los verbos de cada día.",
    "notes": [
      "山 yama = montaña · 川 kawa = río · 海 umi = mar. En nombres de montañas, 山 se lee さん: 富士山 fujisan = el monte Fuji.",
      "駅 eki = estación · 店 mise = tienda · 学校 gakkou = escuela, instituto. 駅前 ekimae = la zona de delante de la estación.",
      "行 iku = ir · 来 kuru = venir · 帰 kaeru = volver (a tu lugar). 行きます いきます = voy; 帰ります かえります = vuelvo.",
      "食 tabe- = comer · 飲 no- = beber: 食べます たべます · 飲みます のみます."
    ],
    "qs": [
      {
        "id": "kanji3-0",
        "q": "¿Qué significa 山 (yama)?",
        "opts": [
          "montaña",
          "río",
          "mar",
          "bosque"
        ],
        "a": 0,
        "why": "山 = montaña."
      },
      {
        "id": "kanji3-1",
        "q": "¿Cómo se lee 川?",
        "opts": [
          "かわ",
          "やま",
          "うみ",
          "そら"
        ],
        "a": 0,
        "why": "川 kawa = río."
      },
      {
        "id": "kanji3-2",
        "q": "駅 es…",
        "opts": [
          "la estación",
          "la tienda",
          "la escuela",
          "el tren"
        ],
        "a": 0,
        "why": "駅 eki = estación."
      },
      {
        "id": "kanji3-3",
        "q": "行きます いきます significa…",
        "opts": [
          "voy / ir",
          "vengo",
          "vuelvo",
          "veo"
        ],
        "a": 0,
        "why": "行 = ir."
      },
      {
        "id": "kanji3-4",
        "q": "富士山 fujisan es…",
        "opts": [
          "el monte Fuji",
          "el río Fuji",
          "la ciudad Fuji",
          "el lago Fuji"
        ],
        "a": 0,
        "why": "山 se lee さん en nombres de montañas."
      },
      {
        "id": "kanji3-5",
        "q": "¿Qué verbo es 帰ります かえります?",
        "opts": [
          "volver (a casa)",
          "ir",
          "venir",
          "llegar"
        ],
        "a": 0,
        "why": "帰 = volver a tu lugar."
      },
      {
        "id": "kanji3-6",
        "q": "店 みせ significa…",
        "opts": [
          "tienda",
          "estación",
          "mar",
          "escuela"
        ],
        "a": 0,
        "why": "店 mise = tienda."
      },
      {
        "id": "kanji3-7",
        "q": "食べます usa el kanji…",
        "opts": [
          "食",
          "飲",
          "見",
          "行"
        ],
        "a": 0,
        "why": "食 tabe- = comer."
      },
      {
        "id": "kanji3-8",
        "q": "海 うみ es…",
        "opts": [
          "el mar",
          "el río",
          "la montaña",
          "el cielo"
        ],
        "a": 0,
        "why": "海 = mar."
      }
    ]
  },
  {
    "id": "shopping",
    "unidad": 4,
    "title": "En la tienda: precios y cómo pedir",
    "desc": "いくら・〜円・これをください para comprar sin líos.",
    "notes": [
      "これはいくらですか。Kore wa ikura desu ka. = ¿Cuánto cuesta esto? これ esto · それ eso · あれ aquello.",
      "Los precios van con 〜円: せんえんです = mil yenes. 百 hyaku = cien · 千 sen = mil · 万 man = diez mil.",
      "これをください。Kore o kudasai. = Esto, por favor. 〜をください es la forma de pedir algo concreto al comprar.",
      "たかいです = es caro · やすいです = es barato. Para decir que no con tacto: ちょっとたかいです… = se me va un poco de precio."
    ],
    "qs": [
      {
        "id": "shopping-0",
        "q": "«¿Cuánto cuesta esto?»: これは＿＿ですか。",
        "opts": [
          "いくら",
          "いつ",
          "どこ",
          "だれ"
        ],
        "a": 0,
        "why": "いくら ikura = cuánto (de dinero)."
      },
      {
        "id": "shopping-1",
        "q": "¿Qué pides con これをください?",
        "opts": [
          "esto, por favor (al comprar)",
          "la cuenta",
          "permiso",
          "la hora"
        ],
        "a": 0,
        "why": "〜をください pide algo concreto."
      },
      {
        "id": "shopping-2",
        "q": "千円 せんえん son…",
        "opts": [
          "mil yenes",
          "cien yenes",
          "diez mil yenes",
          "diez yenes"
        ],
        "a": 0,
        "why": "千 sen = mil."
      },
      {
        "id": "shopping-3",
        "q": "これ・それ・あれ: あれ apunta a algo…",
        "opts": [
          "lejos de los dos",
          "cerca de mí",
          "cerca de la otra persona",
          "dentro de la tienda"
        ],
        "a": 0,
        "why": "あれ = aquello (lejano a ambos)."
      },
      {
        "id": "shopping-4",
        "q": "«Es caro»: たかいです。Su contrario:",
        "opts": [
          "やすいです",
          "おいしいです",
          "おおきいです",
          "ちいさいです"
        ],
        "a": 0,
        "why": "やすい = barato."
      },
      {
        "id": "shopping-5",
        "q": "一万円 いちまんえん son…",
        "opts": [
          "diez mil yenes",
          "mil yenes",
          "cien mil yenes",
          "cien yenes"
        ],
        "a": 0,
        "why": "万 man = 10.000."
      },
      {
        "id": "shopping-6",
        "q": "Forma suave de decir que no lo compras:",
        "opts": [
          "ちょっとたかいです…",
          "ぜったいだめです",
          "いらない、以上",
          "かえ！"
        ],
        "a": 0,
        "why": "ちょっと… suaviza el rechazo."
      },
      {
        "id": "shopping-7",
        "q": "«¿Tiene uno más grande?»: もっとおおきいのはありますか。もっと =",
        "opts": [
          "más",
          "menos",
          "muy",
          "apenas"
        ],
        "a": 0,
        "why": "もっと motto = más."
      },
      {
        "id": "shopping-8",
        "q": "ください ya lo conocías de…",
        "opts": [
          "〜てください (pedir favores)",
          "〜ましょう",
          "〜たいです",
          "〜たり"
        ],
        "a": 0,
        "why": "Es el mismo ください de las peticiones corteses."
      }
    ]
  },
  {
    "id": "restaurant",
    "unidad": 4,
    "title": "En el restaurante: pedir y pagar",
    "desc": "おねがいします・おかいけい・いただきます en la mesa.",
    "notes": [
      "すみません！= ¡Disculpe! Sirve para llamar al camarero. メニューをおねがいします = la carta, por favor.",
      "らーめんをひとつおねがいします。= Un ramen, por favor. おねがいします pide con cortesía; ひとつ・ふたつ・みっつ cuentan cosas en general (1, 2, 3).",
      "おかいけいをおねがいします。= La cuenta, por favor. べつべつに = cada uno paga lo suyo.",
      "いただきます se dice antes de comer y ごちそうさまでした al terminar. おいしいです = está rico."
    ],
    "qs": [
      {
        "id": "restaurant-0",
        "q": "Para llamar al camarero:",
        "opts": [
          "すみません！",
          "ごちそうさま！",
          "いただきます！",
          "どうも！"
        ],
        "a": 0,
        "why": "すみません llama la atención con cortesía."
      },
      {
        "id": "restaurant-1",
        "q": "«Un ramen, por favor»: らーめんをひとつ＿＿。",
        "opts": [
          "おねがいします",
          "あります",
          "ですか",
          "いきます"
        ],
        "a": 0,
        "why": "おねがいします = por favor (petición)."
      },
      {
        "id": "restaurant-2",
        "q": "¿Qué pides con おかいけいをおねがいします?",
        "opts": [
          "la cuenta",
          "más agua",
          "la carta",
          "otro plato"
        ],
        "a": 0,
        "why": "おかいけい okaikei = la cuenta."
      },
      {
        "id": "restaurant-3",
        "q": "ひとつ・ふたつ・みっつ cuentan…",
        "opts": [
          "cosas en general (1, 2, 3)",
          "personas",
          "vasos",
          "minutos"
        ],
        "a": 0,
        "why": "Es el contador general 〜つ."
      },
      {
        "id": "restaurant-4",
        "q": "Antes de comer se dice…",
        "opts": [
          "いただきます",
          "ごちそうさまでした",
          "すみません",
          "おげんきで"
        ],
        "a": 0,
        "why": "いただきます abre la comida."
      },
      {
        "id": "restaurant-5",
        "q": "Al terminar de comer:",
        "opts": [
          "ごちそうさまでした",
          "いただきます",
          "おはよう",
          "またね"
        ],
        "a": 0,
        "why": "ごちそうさまでした agradece la comida."
      },
      {
        "id": "restaurant-6",
        "q": "べつべつに (betsu betsu ni) al pagar significa…",
        "opts": [
          "cada uno paga lo suyo",
          "todo junto",
          "invita la casa",
          "más tarde"
        ],
        "a": 0,
        "why": "Pago por separado."
      },
      {
        "id": "restaurant-7",
        "q": "おいしいです significa…",
        "opts": [
          "está rico",
          "está caro",
          "está lleno",
          "está frío"
        ],
        "a": 0,
        "why": "おいしい = rico, sabroso."
      },
      {
        "id": "restaurant-8",
        "q": "«La carta, por favor»: メニューを＿＿。",
        "opts": [
          "おねがいします",
          "たべます",
          "みました",
          "いきます"
        ],
        "a": 0,
        "why": "Petición con おねがいします."
      }
    ]
  },
  {
    "id": "directions",
    "unidad": 4,
    "title": "Direcciones y transporte",
    "desc": "まっすぐ・右・左・のります・おります para moverte.",
    "notes": [
      "まっすぐいってください。Massugu itte kudasai. = Siga recto. 右 みぎ = derecha · 左 ひだり = izquierda.",
      "つぎのかどをみぎにまがってください。= Gire a la derecha en la próxima esquina. かど kado = esquina · まがります = girar.",
      "えきはどこですか。= ¿Dónde está la estación? ちかい chikai = cercano · とおい tooi = lejano. このへん = por esta zona.",
      "でんしゃにのります = subir al tren · おります = bajarse. しんかんせん shinkansen = el tren bala."
    ],
    "qs": [
      {
        "id": "directions-0",
        "q": "«Siga recto»: ＿＿いってください。",
        "opts": [
          "まっすぐ",
          "みぎ",
          "ひだり",
          "ゆっくり"
        ],
        "a": 0,
        "why": "まっすぐ massugu = recto."
      },
      {
        "id": "directions-1",
        "q": "右 みぎ es…",
        "opts": [
          "derecha",
          "izquierda",
          "delante",
          "detrás"
        ],
        "a": 0,
        "why": "みぎ = derecha."
      },
      {
        "id": "directions-2",
        "q": "«Gire a la izquierda en la esquina»: かどを＿＿にまがってください。",
        "opts": [
          "ひだり",
          "まっすぐ",
          "うえ",
          "そと"
        ],
        "a": 0,
        "why": "ひだり hidari = izquierda."
      },
      {
        "id": "directions-3",
        "q": "¿Cómo preguntas dónde está la estación?",
        "opts": [
          "えきはどこですか",
          "えきはいつですか",
          "えきはだれですか",
          "えきはなんですか"
        ],
        "a": 0,
        "why": "どこ doko = dónde."
      },
      {
        "id": "directions-4",
        "q": "でんしゃにのります significa…",
        "opts": [
          "subir al tren",
          "bajar del tren",
          "esperar el tren",
          "ver el tren"
        ],
        "a": 0,
        "why": "のります norimasu = subir (al transporte)."
      },
      {
        "id": "directions-5",
        "q": "Su contrario, おります, es…",
        "opts": [
          "bajarse",
          "subirse",
          "sentarse",
          "correr"
        ],
        "a": 0,
        "why": "おります orimasu = bajar."
      },
      {
        "id": "directions-6",
        "q": "ちかい y とおい significan…",
        "opts": [
          "cercano y lejano",
          "rápido y lento",
          "caro y barato",
          "nuevo y viejo"
        ],
        "a": 0,
        "why": "ちかい = cerca; とおい = lejos."
      },
      {
        "id": "directions-7",
        "q": "かど (kado) es…",
        "opts": [
          "la esquina",
          "el andén",
          "el puente",
          "el semáforo"
        ],
        "a": 0,
        "why": "つぎのかど = la próxima esquina."
      },
      {
        "id": "directions-8",
        "q": "しんかんせん es…",
        "opts": [
          "el tren bala",
          "el metro",
          "el autobús",
          "el taxi"
        ],
        "a": 0,
        "why": "新幹線 shinkansen = tren bala."
      }
    ]
  },
  {
    "id": "plans",
    "unidad": 4,
    "title": "Planes con amigos: invita y queda",
    "desc": "〜ませんか・〜ましょう para proponer planes.",
    "notes": [
      "いっしょにえいがをみませんか。Issho ni eiga o mimasen ka. = ¿Vemos una peli juntos? 〜ませんか invita con suavidad. いっしょに issho ni = juntos.",
      "はい、みましょう！= ¡Sí, veámosla! 〜ましょう propone hacer algo: «vamos a…».",
      "どこであいましょうか。= ¿Dónde quedamos? あいます aimasu = quedar con alguien, encontrarse.",
      "Aceptar: いいですね！= ¡Me apunto! Rechazar con tacto: ごめんなさい、その日はちょっと… = lo siento, ese día me viene mal. ごめんなさい = lo siento."
    ],
    "qs": [
      {
        "id": "plans-0",
        "q": "«¿Vemos una peli juntos?»: いっしょにえいがを＿＿。",
        "opts": [
          "みませんか",
          "みますか",
          "みたいです",
          "みてください"
        ],
        "a": 0,
        "why": "〜ませんか invita con suavidad."
      },
      {
        "id": "plans-1",
        "q": "〜ましょう sirve para…",
        "opts": [
          "proponer «vamos a…»",
          "pedir permiso",
          "prohibir",
          "contar el pasado"
        ],
        "a": 0,
        "why": "みましょう = veámosla."
      },
      {
        "id": "plans-2",
        "q": "いっしょに significa…",
        "opts": [
          "juntos",
          "solo",
          "después",
          "otra vez"
        ],
        "a": 0,
        "why": "いっしょに issho ni = juntos."
      },
      {
        "id": "plans-3",
        "q": "«¿Dónde quedamos?»: どこで＿＿ましょうか。",
        "opts": [
          "あい",
          "いき",
          "たべ",
          "かい"
        ],
        "a": 0,
        "why": "あいます = quedar con alguien."
      },
      {
        "id": "plans-4",
        "q": "Respuesta entusiasta a una invitación:",
        "opts": [
          "いいですね！",
          "ちょっと…",
          "ざんねん！",
          "だめです"
        ],
        "a": 0,
        "why": "いいですね = me apunto."
      },
      {
        "id": "plans-5",
        "q": "Rechazo suave y natural:",
        "opts": [
          "その日はちょっと…",
          "ぜったいいやです",
          "いきませんよ",
          "うるさいです"
        ],
        "a": 0,
        "why": "ちょっと…, sin terminar la frase, es el no cortés."
      },
      {
        "id": "plans-6",
        "q": "«¿Quedamos mañana?»: あした＿＿ませんか。",
        "opts": [
          "あい",
          "あって",
          "あいまし",
          "あった"
        ],
        "a": 0,
        "why": "あいませんか invita a quedar."
      },
      {
        "id": "plans-7",
        "q": "えきの前で＿＿ましょう。= Quedemos delante de la estación.",
        "opts": [
          "あい",
          "のり",
          "おり",
          "あり"
        ],
        "a": 0,
        "why": "あいましょう = quedemos."
      },
      {
        "id": "plans-8",
        "q": "ごめんなさい significa…",
        "opts": [
          "lo siento / perdón",
          "gracias",
          "hola",
          "adiós"
        ],
        "a": 0,
        "why": "Disculpa habitual también al rechazar planes."
      }
    ]
  }
];
