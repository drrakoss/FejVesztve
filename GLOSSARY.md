# Fejvesztve

A browser arcade driving game for friends: solo sprints, online races and a shared city to drive around in together.

## Language

### Rooms and players

**Host** (Házigazda):
The player who created the room; their game runs the shared world for everyone in it.
_Avoid_: Server, owner, admin

**Free roam** (Szabad autózás):
The shared city where players drive around together without a finish line.
_Avoid_: Open world, freeplay, sandbox

### Party

**Party round** (Parti kör):
A short, timed game the host starts during free roam, in which every player takes part and nobody is eliminated.
_Avoid_: Mini-game, game mode, match

**Arena** (Aréna):
The walled area a party round is played in; every player is moved inside when the round starts and can't leave until it ends.
_Avoid_: Map, zone, pitch

**Modifier** (Káosz):
A single rule change that applies to one party round, such as ice or bumper cars.
_Avoid_: Power-up, mutator, effect

**Hot potato** (Forró krumpli):
A party round in which a bomb passes between cars on contact and goes off on whoever holds it when the fuse runs out.
_Avoid_: Bomb tag

**Bomb** (Bomba):
The object players pass around in hot potato; there is one for every five players.
_Avoid_: Potato, hot item

**Sumo** (Szumó):
A party round in which players push each other out of a ring.
_Avoid_: King of the hill

**Ring-out** (Kilökés):
A car leaving the sumo ring; it costs that player a point and gives one to the car that touched them in the last few seconds, if any.
_Avoid_: Fall, elimination, death

**Ghost** (Szellem):
A car that has just respawned after a ring-out; for a moment other cars pass through it.
_Avoid_: Invincible, shield, spawn protection

**Party points** (Partipont):
Points the top three of each party round earn (3, 2, 1), summed across the whole night.
_Avoid_: Score, XP, round points

**Podium** (Dobogó):
The moment after a party round when the top three are shown and the winner's face fills everyone's screen.
_Avoid_: Results screen, scoreboard
