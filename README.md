# news-image-20261128

[![competition](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/toirant/news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/toirant/news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128)

Sum up 28 November's world news in one image — entry for the
[news-image-20261128](https://make.fun/bounty/news-image-20261128) bounty on
[make.fun](https://make.fun). Reward $100 ($20 / $12 / $6 / $2 / $1.20),
deadline 2026-11-30T00:00:00Z, free entry.

## The image

A newspaper front page, "THE WORLD TODAY — SATURDAY 28 NOVEMBER 2026",
drawn entirely in code (a 5x7 bitmap font, vector pictograms and a
hand-rolled PNG encoder, standard library only). It covers the day's
news as reported on 28 November 2026:

- **Afghanistan — school blast kills 10.** An explosion at a depot
  storing mining explosives beside a middle school in Asadabad, Kunar,
  killed 10 people, most of them students, and wounded about 110.
- **Ukraine — record drone night.** Moscow claims a record 1,246
  Ukrainian drones downed overnight; nine civilians were killed. Kyiv
  proposes a Black Sea ceasefire; Moscow has not replied.
- **Taiwan — votes under warplanes.** Taiwan voted for mayors in 22
  cities and counties, with a vote on nuclear power, as China sent 33
  warplanes and eight warships around the island.
- **Myanmar — wedding airstrike.** An airstrike hit a wedding venue;
  about 20 people died, including children.
- **Gaza — two MSF staff killed.** An Israeli strike killed two
  Doctors Without Borders staff at a Gaza City clinic; 17 of its staff
  have now been killed in Gaza.
- **The Gulf — ship disabled.** US forces disabled the Pacific Archer
  at the Iran blockade; Saudi defences downed a Houthi missile aimed
  at Riyadh.

Ticker: Germany passes a record 556 billion euro budget; Kenya cult
leader guilty over 123 deaths; Spain votes Sunday, right ahead; Peru
helicopter crash kills 8; UN: hunger to deepen in 16 hotspots.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024 x 1024 PNG, ~22 KB). The program runs
twice and writes identical bytes — fixed PNG filter, fixed zlib level,
no timestamps in the file. It never deletes the output directory.
