export interface PlanDay {
  reference: string;
  reflection: string;
  prayer: string;
}

export interface ReadingPlan {
  id: string;
  title: string;
  description: string;
  days: PlanDay[];
  image: string;
}

export const READING_PLANS: ReadingPlan[] = [
  // --- PLAN 1: PSALM 23 (Moved to top) ---
  {
    id: "psalm23",
    title: "6 Days of Psalm 23",
    description: "Walk through the Shepherd's Psalm one verse at a time, alongside the voices of John, Isaiah, Ezekiel, and Peter.",
    image: "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1000&q=80",
    days: [
      {
        reference: "Psalms 23:1",
        reflection: "“The LORD is my shepherd; I shall not want.” David begins not with a doctrine but with a relationship — “my shepherd.” Jesus takes up that same title in John 10:11, and He does not merely tend the sheep; He lays down His life for them. When the Shepherd is the Good Shepherd, want loses its power over us.",
        prayer: "Good Shepherd, thank You for claiming me as Your own. Teach me to trust that with You I have everything I truly need. Amen."
      },
      {
        reference: "Psalms 23:2",
        reflection: "“He makes me lie down in green pastures. He leads me beside still waters.” A shepherd knows that sheep will not rest if they are anxious, hungry, or afraid. Isaiah 40:11 shows us the same Shepherd — He gathers the lambs in His arms and gently leads those that are with young. Rest is not a reward for good behavior; it is the gift of a Shepherd who knows what we need before we ask.",
        prayer: "Tender Shepherd, quiet my restless heart today. Lead me to the green pastures and still waters You have prepared, and help me to receive Your rest as a gift. Amen."
      },
      {
        reference: "Psalms 23:3",
        reflection: "“He restores my soul. He leads me in paths of righteousness for His name's sake.” The Shepherd does not simply point the way; He walks ahead of us. Ezekiel 34:11-12 promises that God Himself will search for His sheep and rescue them from every place where they have been scattered. Restoration is not something we achieve — it is something the Shepherd does for His own name's sake.",
        prayer: "Searching Shepherd, find me in the places I have wandered. Restore my soul and lead me in the paths of righteousness, not for my glory but for Yours. Amen."
      },
      {
        reference: "Psalms 23:4",
        reflection: "“Even though I walk through the valley of the shadow of death, I will fear no evil, for You are with me; Your rod and Your staff, they comfort me.” Notice the shift from “He” to “You.” In the valley, the Shepherd is not a distant idea — He is a present Person. Ezekiel 34:11-12 again: “I Myself will search for My sheep and will seek them out.” The rod and staff are not weapons against us; they are the Shepherd's tools of protection and rescue.",
        prayer: "Shepherd who walks with me, thank You that I never go through the valley alone. Your presence is my comfort, Your rod and staff my peace. Amen."
      },
      {
        reference: "Psalms 23:5",
        reflection: "“You prepare a table before me in the presence of my enemies; You anoint my head with oil; my cup overflows.” In 1 Peter 2:25 we were “like sheep going astray,” but Peter says “now you have returned to the Shepherd and Overseer of your souls.” The One who searches for the lost does not scold them when they return — He prepares a feast and anoints them with oil. Grace is not merely forgiveness; it is abundance.",
        prayer: "Returning Shepherd, thank You that You do not merely accept me back — You honor me. Fill my cup until it overflows with Your goodness. Amen."
      },
      {
        reference: "Psalms 23:6",
        reflection: "“Surely goodness and mercy shall follow me all the days of my life, and I shall dwell in the house of the LORD forever.” The word “follow” is the Hebrew verb radaph — it means to pursue, to chase down. Goodness and mercy are not trailing politely behind us; they are hunting us down every day of our lives. And the destination is not just a place — it is the Shepherd Himself, whose voice Jesus says His sheep will hear and follow (John 10:11, 27-28).",
        prayer: "Good Shepherd, thank You that Your goodness and mercy chase me all my days. Let me dwell in Your house and hear Your voice forever. Amen."
      }
    ]
  },

  // --- PLAN 2: PEACE ---
  {
    id: "peace",
    title: "7 Days of Peace",
    description: "Find calm in the chaos with scriptures focused on God's peace.",
    image: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1000&q=80",
    days: [
      {
        reference: "Philippians 4:6-7",
        reflection: "Anxiety is a heavy burden, but God invites us to hand it over to Him through prayer. His peace is not dependent on our circumstances; it guards our hearts and minds.",
        prayer: "Father, I give You my anxieties today. Thank You for the peace that surpasses all understanding. Guard my heart and mind in Christ Jesus. Amen."
      },
      {
        reference: "John 14:27",
        reflection: "The peace Jesus gives is different from the world's peace. It's not a temporary feeling; it's a deep, unshakable calm that comes from knowing He is in control.",
        prayer: "Prince of Peace, quiet the noise in my mind today. I trade my anxiety for Your peace. Help me rest in Your presence. Amen."
      },
      {
        reference: "Isaiah 26:3",
        reflection: "Perfect peace comes from a mind that is stayed on God. When we fix our thoughts on His faithfulness, our trust in Him grows, and fear fades away.",
        prayer: "Lord, help me to fix my mind on You today. I trust in You, and I choose to rest in Your perfect peace. Amen."
      },
      {
        reference: "Psalm 4:8",
        reflection: "Sleep is an act of trust. When we lie down at night, we acknowledge that we cannot fix everything, but God can hold us safely through the night.",
        prayer: "Father, as I go through this day, prepare my heart for rest. Thank You for keeping me safe and giving me peace as I sleep. Amen."
      },
      {
        reference: "Psalm 29:11",
        reflection: "God doesn't just give us peace; He is our peace. He gives strength to His people and blesses them with peace that endures through every trial.",
        prayer: "Lord, thank You for being my source of strength and peace. Help me to walk in Your peace today and share it with others. Amen."
      },
      {
        reference: "Colossians 3:15",
        reflection: "We are called to let the peace of Christ rule in our hearts. This means allowing His peace to be the umpire of our decisions and the filter for our emotions.",
        prayer: "Father, let Your peace rule in my heart today. I am thankful for the peace You have given me. Help me to live in harmony with others. Amen."
      },
      {
        reference: "Numbers 6:24-26",
        reflection: "God's blessing is a blessing of peace. When His face shines upon us, we experience a wholeness and well-being that the world cannot offer.",
        prayer: "Lord, bless me and keep me. Make Your face shine upon me and be gracious to me. Turn Your face toward me and give me peace. Amen."
      }
    ]
  },

  // --- PLAN 3: FAITH ---
  {
    id: "faith",
    title: "14 Days of Faith",
    description: "Build your trust in God and step out in bold faith.",
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80",
    days: [
      {
        reference: "Hebrews 11:1",
        reflection: "Faith is the assurance of things hoped for, the conviction of things not seen. It's not a blind leap; it's a confident trust in God's character and promises.",
        prayer: "Father, strengthen my faith today. Help me to trust in Your promises even when I can't see the outcome. Amen."
      },
      {
        reference: "Proverbs 3:5-6",
        reflection: "Trusting in the Lord means letting go of our need to understand everything. It's acknowledging Him in every decision and allowing Him to direct our path.",
        prayer: "Lord, help me to trust You with all my heart today. I don't want to lean on my own understanding. Guide my paths. Amen."
      },
      {
        reference: "Mark 11:24",
        reflection: "Prayer is an act of faith. When we pray, we are trusting that God hears us and is able to do abundantly more than we can ask or imagine.",
        prayer: "Father, increase my faith today. Help me to pray with boldness and believe that You are working, even when I don't see it yet. Amen."
      },
      {
        reference: "2 Corinthians 5:7",
        reflection: "We walk by faith, not by sight. We don't need to see the whole path to take the next step; we just need to trust the One who leads us.",
        prayer: "Lord, help me to walk by faith today. When I can't see what's ahead, help me to trust in Your guidance. Amen."
      },
      {
        reference: "James 1:5-6",
        reflection: "Faith is essential when we ask God for wisdom. We must believe that He is a generous God who desires to give us the understanding we need.",
        prayer: "Father, I need Your wisdom today. Help me to ask in faith, without doubting, and to trust the direction You give me. Amen."
      },
      {
        reference: "Romans 10:17",
        reflection: "Faith comes from hearing the Word of God. The more we immerse ourselves in Scripture, the stronger our faith becomes.",
        prayer: "Lord, help me to spend time in Your Word today. Let it build my faith and draw me closer to You. Amen."
      },
      {
        reference: "Ephesians 2:8-9",
        reflection: "Faith is a gift from God. We can't earn it, and we can't boast about it. It's by His grace that we are saved through believing.",
        prayer: "Father, thank You for the gift of faith. Help me to live in the reality of Your grace today, resting in Your love. Amen."
      },
      {
        reference: "Matthew 17:20",
        reflection: "Even a tiny amount of faith can move mountains. The power is not in the size of our faith, but in the size of our God.",
        prayer: "Lord, thank You that even a small faith can do great things in Your hands. Increase my faith and use me for Your glory. Amen."
      },
      {
        reference: "Hebrews 12:2",
        reflection: "Jesus is the founder and perfecter of our faith. When we fix our eyes on Him, our faith grows, and we are able to run our race with endurance.",
        prayer: "Father, help me to fix my eyes on Jesus today. He is the source and perfection of my faith. Keep me focused on Him. Amen."
      },
      {
        reference: "Isaiah 40:31",
        reflection: "Waiting on the Lord requires faith. It's an active trust that renews our strength and enables us to soar like eagles.",
        prayer: "Lord, I am waiting on You today. Renew my strength so I can walk and not faint, and run without growing weary. Amen."
      },
      {
        reference: "Romans 8:28",
        reflection: "Faith helps us trust that God is working all things together for good. Even the hard things have a purpose in His plan.",
        prayer: "Father, thank You that You are working all things together for my good. Help me to trust Your process and Your timing. Amen."
      },
      {
        reference: "James 2:17",
        reflection: "Faith without works is dead. True faith is demonstrated through action. When we believe God, we step out and do what He says.",
        prayer: "Lord, help me to be a doer of Your Word today. Let my actions reflect my faith and point others toward You. Amen."
      },
      {
        reference: "1 Peter 1:8-9",
        reflection: "Even though we haven't seen Jesus, we love Him and believe in Him. This faith brings us joy and the salvation of our souls.",
        prayer: "Father, Thank You for the joy of loving Jesus. Help me to live in the hope of my salvation today. Amen."
      },
      {
        reference: "2 Timothy 4:7",
        reflection: "Paul finished his race by keeping the faith. We are also called to hold on to our faith until the very end.",
        prayer: "Lord, help me to keep the faith today. Let me finish the work You have given me with joy and faithfulness. Amen."
      }
    ]
  },

  // --- PLAN 4: HOPE ---
  {
    id: "hope",
    title: "30 Days of Hope",
    description: "Anchor your soul in the promises of God and find hope for every tomorrow.",
    image: "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1000&q=80",
    days: [
      {
        reference: "Jeremiah 29:11",
        reflection: "God's plans for you are good. Even when the present feels uncertain, He has a future and a hope prepared for you.",
        prayer: "Father, thank You for the plans You have for me. Help me to trust in Your good and perfect will. Amen."
      },
      {
        reference: "Romans 15:13",
        reflection: "The God of hope fills us with all joy and peace as we trust in Him. Our hope is not in our circumstances, but in Him.",
        prayer: "Lord, fill me with Your joy and peace today. May my hope overflow because of Your faithfulness. Amen."
      },
      {
        reference: "Psalm 42:11",
        reflection: "When our souls are downcast, we can put our hope in God. He is our Savior and our God, and He will not fail us.",
        prayer: "Father, I put my hope in You today. You are my rock and my salvation. Lift my spirit and restore my joy. Amen."
      },
      {
        reference: "Lamentations 3:22-23",
        reflection: "God's mercies are new every morning. His faithfulness is great, and His love never ceases.",
        prayer: "Lord, thank You for Your new mercies today. Great is Your faithfulness. Help me to trust You afresh each day. Amen."
      },
      {
        reference: "Hebrews 6:19",
        reflection: "We have a hope that is an anchor for the soul. It is firm and secure, holding us steady through the storms of life.",
        prayer: "Father, thank You for the anchor of hope in Christ. Help me to hold fast to You no matter what comes my way. Amen."
      },
      {
        reference: "Psalm 31:24",
        reflection: "We are called to be strong and take heart, all who put their hope in the Lord. He will not disappoint us.",
        prayer: "Lord, give me strength and courage today. I put my hope in You, knowing You are faithful. Amen."
      },
      {
        reference: "Isaiah 40:31",
        reflection: "Those who hope in the Lord will renew their strength. They will soar on wings like eagles; they will run and not grow weary.",
        prayer: "Father, renew my strength today. I place my hope in You and trust that You will sustain me. Amen."
      },
      {
        reference: "Romans 8:24-25",
        reflection: "Hope that is seen is no hope at all. We wait for our hope with patience and perseverance, trusting in God's perfect timing.",
        prayer: "Lord, teach me to wait with patience. Strengthen my hope in You as I wait for Your promises to be fulfilled. Amen."
      },
      {
        reference: "Psalm 33:18",
        reflection: "The eyes of the Lord are on those who fear Him, those whose hope is in His unfailing love. We are seen and held.",
        prayer: "Father, thank You for Your watchful eyes on me. I place my hope in Your unfailing love. Amen."
      },
      {
        reference: "1 Peter 1:3",
        reflection: "We have been born again into a living hope through the resurrection of Jesus Christ from the dead.",
        prayer: "Lord, thank You for the living hope I have in Jesus. Help me to live in the reality of this new life. Amen."
      },
      {
        reference: "Psalm 71:14",
        reflection: "We can praise God with increasing hope and faith, even when we are faced with difficulty. He is worthy of our trust.",
        prayer: "Father, help me to praise You in every season. You are my hope, and I trust in You alone. Amen."
      },
      {
        reference: "Titus 2:13",
        reflection: "We wait for the blessed hope—the appearing of the glory of our great God and Savior, Jesus Christ.",
        prayer: "Lord, thank You for the promise of Your return. Keep my heart focused on the hope I have in You. Amen."
      },
      {
        reference: "Psalm 130:5",
        reflection: "We wait for the Lord, our whole being waits, and in His word we put our hope. His word is our firm foundation.",
        prayer: "Father, I wait for You. I place my hope in Your promises. Strengthen my faith as I trust in You. Amen."
      },
      {
        reference: "Romans 5:5",
        reflection: "Hope does not put us to shame, because God's love has been poured out into our hearts through the Holy Spirit.",
        prayer: "Lord, thank You for Your love. Fill me with hope today and remind me of Your constant presence in my life. Amen."
      },
      {
        reference: "Psalm 39:7",
        reflection: "Our hope is in the Lord alone. He is the source of all our hope, and He will never let us go.",
        prayer: "Father, my hope is in You. Help me to lean on You in every circumstance and trust Your plan for my life. Amen."
      },
      {
        reference: "Hebrews 10:23",
        reflection: "We can hold unswervingly to the hope we profess, because the One who promised is faithful.",
        prayer: "Lord, thank You for Your faithfulness. Help me to hold onto the hope I have in You, no matter what comes my way. Amen."
      },
      {
        reference: "Psalms 62:5",
        reflection: "Find rest in God alone, for our hope comes from Him. He is our refuge and our strength.",
        prayer: "Father, help me to find rest in You. You are my hope and my salvation. I trust in You. Amen."
      },
      {
        reference: "Ephesians 1:18",
        reflection: "We have the hope to which God has called us. Our hope is not in this world, but in our glorious inheritance in Christ.",
        prayer: "Lord, open the eyes of my heart. Help me to understand the hope I have in You and the richness of Your inheritance. Amen."
      },
      {
        reference: "Psalms 31:19",
        reflection: "God has stored up good things for those who fear Him, and He shows His goodness to those who take refuge in Him.",
        prayer: "Father, thank You for Your goodness and faithfulness. I trust in You and place my hope in Your promises. Amen."
      },
      {
        reference: "Romans 12:12",
        reflection: "We are called to be joyful in hope, patient in affliction, and faithful in prayer. Our hope is a source of joy.",
        prayer: "Lord, fill me with joy and hope today. Help me to be patient in hard times and faithful in prayer. Amen."
      },
      {
        reference: "Psalms 119:114",
        reflection: "God is our refuge and our shield. We can put our hope in His word, trusting in His promises.",
        prayer: "Father, thank You for the comfort and hope I find in Your word. Help me to trust You with all my heart. Amen."
      },
      {
        reference: "Colossians 1:27",
        reflection: "Christ in us is the hope of glory. Our hope is not in our own strength, but in the presence of Jesus in us.",
        prayer: "Lord, thank You for the hope I have in Christ. Help me to live in the reality of His presence in me. Amen."
      },
      {
        reference: "Psalms 38:15",
        reflection: "We can wait for the Lord and trust in His perfect timing. He is our God, and He will answer us.",
        prayer: "Father, I wait for You. Help me to trust Your timing and believe that You are working all things for good. Amen."
      },
      {
        reference: "Hebrews 11:1",
        reflection: "Faith is the substance of things hoped for, the evidence of things not seen. Our faith is rooted in our hope in God.",
        prayer: "Lord, strengthen my faith today. Help me to trust in Your promises and hold onto the hope I have in You. Amen."
      },
      {
        reference: "Psalms 27:14",
        reflection: "We can wait for the Lord and be strong. Our hope is not in our own abilities, but in His unwavering faithfulness.",
        prayer: "Father, help me to wait on You and be strong. You are my hope, and I trust in You with all my heart. Amen."
      },
      {
        reference: "Romans 8:24-25",
        reflection: "Our hope is in our future salvation. We wait for it with patience and perseverance, knowing that God will fulfill His promises.",
        prayer: "Lord, thank You for the hope I have in You. Help me to be patient and persevere as I wait for Your return. Amen."
      },
      {
        reference: "Psalms 65:5",
        reflection: "You answer us with awesome and righteous deeds, God our Savior, the hope of all the ends of the earth.",
        prayer: "Father, thank You for Your faithfulness. You are the hope of all nations. Help me to trust in You. Amen."
      },
      {
        reference: "1 Peter 1:13",
        reflection: "We are called to set our hope fully on the grace that will be brought to us when Jesus Christ is revealed.",
        prayer: "Lord, help me to set my hope fully on Your grace. I trust in You and look forward to the day when I will see You face to face. Amen."
      },
      {
        reference: "Psalms 13:5",
        reflection: "We can trust in God's unfailing love and rejoice in His salvation, even in the darkest of times.",
        prayer: "Father, Thank You for Your unfailing love. Help me to trust in You and rejoice in Your salvation. Amen."
      },
      {
        reference: "Hebrews 6:11",
        reflection: "We are called to diligently seek God and show the same earnestness to have the full assurance of hope until the end.",
        prayer: "Lord, help me to diligently seek You today. Strengthen my hope and give me the full assurance that comes from You. Amen."
      }
    ]
  }
];