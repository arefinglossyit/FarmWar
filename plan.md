# FarmWar — Game Plan

Status: **APPROVED 2026-12-01**. Decisions are recorded in section 9.
All numbers are starting values to be tuned in playtests.

## 1. Concept

FarmWar is an online 1v1 game with two halves:

- **Farm (peace time):** you run a chicken farm. You do chores, earn coins, buy feed, and buy better chicken breeds as you level up.
- **War (battle time):** you have a beef with another farm owner. Both sides send a squad of chickens to the fence line and they fling poop at each other. Last farm with a chicken standing wins and takes the rewards.

The farm makes your chickens stronger; the war is where you prove it and earn the big rewards that grow the farm faster.

**Tone:** silly, cartoonish, gross-out humour. Nothing gory: chickens get "knocked out" (covered in poop and run off), never killed.

## 2. Core loop

```
Do chores  ->  earn coins + XP  ->  buy feed / chickens  ->  pick squad
    ^                                                           |
    |                                                           v
Rewards (coins, XP, trophies)  <-  win or lose  <-  1v1 poop war
```

A session should work in 5 minutes: a couple of chores, one battle (about 2 minutes), spend the winnings.

## 3. Farm mode

### 3.1 Chores (how you earn)

| Chore | How it works | Reward |
|---|---|---|
| Collect eggs | Each chicken lays an egg on a timer (breed-dependent). Tap to collect. Eggs stack up to a cap while you are away. | Coins |
| Feed chickens | Fill the feeder with feed you bought. Fed chickens lay eggs and are battle-ready. | XP |
| Clean the coop | Coop gets dirty over time. Tap to shovel. A dirty coop slows egg laying. | Coins + XP |
| Daily tasks | 3 per day, e.g. "collect 20 eggs", "win 2 wars", "clean the coop 3 times". | Bonus coins + XP |

Timers are calculated on the server from timestamps, so the farm progresses while offline and cannot be cheated by changing the device clock.

### 3.2 Currency and progression

- **Coins:** earned from chores and wars. Spent on feed, chickens, and coop upgrades.
- **XP -> Farm Level:** earned from chores and wars. Each level unlocks a new breed or a coop slot.
- **Trophies:** gained on a win, lost on a loss. Used for matchmaking and the leaderboard.

One soft currency only. No premium currency in v1.

### 3.3 Feed

Feed is the consumable link between the two halves: it keeps the farm running and it is your battle buff.

| Feed | Unlock | Cost | Battle effect (whole squad, one war) |
|---|---|---|---|
| Plain Grain | Lv 1 | 10 | None. Keeps chickens fed. |
| Corn Mix | Lv 3 | 40 | +15% poop damage |
| Protein Pellets | Lv 6 | 80 | +20% HP |
| Spicy Chili Feed | Lv 10 | 150 | Faster fire rate (-20% cooldown) |
| Mystery Beans | Lv 14 | 250 | Poop splashes into adjacent lanes for half damage |

One feed type is chosen per war and is consumed when the war starts.

### 3.4 Breeds

Each chicken has four stats: **HP**, **Damage**, **Cooldown** (seconds between shots), and **Move** (seconds to change lane).

| Breed | Unlock | Cost | HP | Dmg | Cooldown | Move | Role |
|---|---|---|---|---|---|---|---|
| Barnyard Hen | Lv 1 | free x3 | 100 | 20 | 2.0 | 0.6 | Starter, average at everything |
| Leghorn | Lv 2 | 300 | 80 | 18 | 1.4 | 0.4 | Fast shooter, fragile |
| Rhode Island Red | Lv 4 | 700 | 130 | 24 | 2.0 | 0.6 | Solid all-rounder |
| Silkie | Lv 6 | 1,200 | 90 | 15 | 2.2 | 0.5 | Support: hit slows the target's cooldown for 3s |
| Brahma | Lv 9 | 2,500 | 220 | 30 | 3.0 | 1.0 | Tank, slow |
| Sumatra | Lv 12 | 4,000 | 100 | 45 | 2.6 | 0.4 | Glass cannon |
| Ayam Cemani | Lv 16 | 8,000 | 160 | 38 | 1.8 | 0.4 | Elite: every 4th shot is a double shot |

Chickens can also be levelled up with coins (+5% HP and damage per level, cap 10) so early breeds stay useful.

### 3.5 Coop

- Starts with 4 slots. More slots unlock with level and coins (max 12).
- A war squad is 3 chickens chosen from the coop.

## 4. War mode

### 4.1 Battlefield

- Two farms face each other across a fence. The field has **5 lanes**.
- Each player brings **3 chickens**, each standing in its own lane.
- A war lasts at most **120 seconds**.

### 4.2 Controls

Real-time, all three chickens active at once:

- **Tap a chicken, then tap fire:** it flings poop straight down its current lane. Then it is on cooldown.
- **Swipe a chicken left or right:** it moves to the adjacent lane (if free). It cannot fire while moving.

Poop takes about **1 second** to cross the field and hits whichever enemy chicken is in that lane when it lands. So the skill is: read the incoming shots, dodge, and aim where the opponent will be, not where they are.

### 4.3 Winning

- A chicken at 0 HP is knocked out and leaves the field.
- **Win:** all enemy chickens knocked out.
- **Timeout:** the side with more total HP left wins. Exact tie = draw.
- **Disconnect:** 10 seconds to reconnect, otherwise it counts as a loss.

### 4.4 Rewards

| Result | Coins | XP | Trophies |
|---|---|---|---|
| Win | 100 + 10 per enemy trophy tier | 50 | +25 |
| Loss | 20 | 15 | -15 |
| Draw | 50 | 25 | 0 |

Losing still pays a little so a losing streak does not stall the farm.

### 4.5 Finding a fight

- **Quick War:** matched with a random player of similar trophies. Search widens the longer you wait.
- **Call Out a Friend:** create a room code, share it, friend joins. No trophy change (prevents trophy farming).
- **Bot fallback:** if no opponent is found in 20 seconds, play a bot. Needed so the game works with a small player base at launch.

## 5. Technical plan

Kept deliberately small. One language, few dependencies.

| Part | Choice | Why |
|---|---|---|
| Platform | Web browser, mobile-first layout | No app store approval, a link is enough to play. Can be wrapped as a mobile app later. |
| Language | TypeScript, client and server | Battle rules are written once and shared by both sides. |
| Client | Phaser 3 + Vite | Mature 2D engine, handles sprites, input, and scaling. |
| Server | Node.js + `ws` (WebSocket) | The battle is a handful of discrete events, a full multiplayer framework is not needed. |
| Database | SQLite | One file, zero setup. Move to Postgres only if player count demands it. |
| Accounts | Login required: email + password (hashed with scrypt from Node's built-in crypto) | Progress is tied to an account from day one. Google login can be added later. Arrives with milestone 3, when there is progress to save. |
| Hosting | One small VPS | Server and static client on the same box. |

### 5.1 Netcode

- **Server-authoritative.** The client sends only intents: `fire(chicken)`, `move(chicken, lane)`. The server checks cooldowns and lane rules, resolves hits, and broadcasts the result. A hacked client cannot invent damage or coins.
- No physics to sync: a shot is "lane L, lands at time T". Clients just animate it.
- All coin, XP, and purchase logic runs on the server too.

### 5.2 Project layout

```
FarmWar/
  shared/   battle rules, breed + feed data, message types
  server/   WebSocket server, matchmaking, farm logic, SQLite
  client/   Phaser scenes: Farm, Shop, Squad Select, War, Results
```

### 5.3 Data stored per player

`id`, `email`, `password_hash`, `name`, `coins`, `xp`, `level`, `trophies`, feed inventory, list of chickens (breed, level, last egg time), coop state (slots, last cleaned), daily task progress.

## 6. Art and audio

- 2D cartoon style, side-on farm view, top-down-ish battlefield.
- v1 uses placeholder shapes and free asset packs until the game is proven fun. Real art comes after.
- Sound: clucks, splats, a short farm loop and a faster war loop.

## 7. Milestones

The battle is the riskiest part (is flinging poop in lanes actually fun?), so it is built first.

| # | Milestone | Done when |
|---|---|---|
| 1 | **Battle prototype** | One player vs a bot, in the browser, placeholder art. Shared battle rules have tests. We decide if it is fun before going further. |
| 2 | **Online 1v1** | Two browsers can fight via room code. Server validates everything. Reconnect works. |
| 3 | **Farm loop** | Eggs, feeding, cleaning, coins, XP, levels, shop, squad select. Saved in the database. |
| 4 | **Join the halves** | Feed buffs apply in war, war rewards land on the farm, quick-match by trophies, bot fallback. |
| 5 | **Content and balance** | All 7 breeds, 5 feeds, daily tasks, leaderboard. Tuning pass. |
| 6 | **Polish and launch** | Real art and sound, tutorial, deployed to a public URL. |

## 8. Not in v1

Left out on purpose. Each can be added later without reworking the core.

- Real-money purchases, ads, premium currency
- Native iOS/Android apps
- Clans, chat, tournaments, seasons
- Other animals, farm decoration, crop growing
- More than 1v1

## 9. Decisions (made 2026-12-01)

1. **Platform:** web browser first.
2. **Battle style:** real-time lane dodge-and-fling as in section 4.
3. **Squad size:** 3 chickens on 5 lanes.
4. **Stakes:** winner gets fresh rewards from the game. Nothing is taken from the loser.
5. **Accounts:** login required (email + password).
6. **Monetization:** undecided. To be revisited after the prototype has been played.
