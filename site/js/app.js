(function () {
  "use strict";
  const BOOT_T0 = window.performance && performance.now ? performance.now() : 0;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

  /* ================= Constants ================= */
  const KEY = "fikro-data-v1", THEME_KEY = "fikro-theme", SET_KEY = "fikro-settings";
  const COLORS = ["yellow", "pink", "mint", "blue", "lilac", "peach"];
  // Fixed task categories (v3). Order = order in pickers, filters and stats.
  const CATS = ["Family", "Personal", "Work", "Deen", "Health", "Learning", "Finance", "Misc"];
  const DEFAULT_CAT = "Misc";
  // Older category names found in v1/v2 data and backups.
  const OLD_TAG_MAP = { business: "Work", shopping: "Misc" };
  // Extra #shortcuts for the smart input (besides full names and unique prefixes).
  const CAT_ALIAS = { fam: "Family", home: "Family", me: "Personal", self: "Personal", office: "Work", job: "Work", biz: "Work", business: "Work", islam: "Deen", salah: "Deen", namaz: "Deen", prayer: "Deen", gym: "Health", study: "Learning", money: "Finance", bills: "Finance", other: "Misc" };
  const REC = ["daily", "weekly", "monthly"];
  // v6: first-class priority. P1 Urgent, P2 High, P3 Normal (default), P4 Low. Older data (high/med/low) is migrated.
  const PRIS = ["p1", "p2", "p3", "p4"];
  const rank = { p1: 0, p2: 1, p3: 2, p4: 3 };
  const PRI_LABEL = { p1: "Urgent", p2: "High", p3: "Normal", p4: "Low" };
  const PRI_LEGACY = { urgent: "p1", high: "p2", important: "p2", med: "p3", medium: "p3", normal: "p3", low: "p4", 1: "p1", 2: "p2", 3: "p3", 4: "p4" };
  function normPri(v) { const k = String(v == null ? "" : v).trim().toLowerCase(); return rank[k] != null ? k : PRI_LEGACY[k] || "p3"; }
  const DAY = 864e5;
  // v5 planning + reminders
  const DATA_VERSION = 7;
  const HORIZONS = ["week", "month", "quarter", "year"]; // nearest first
  const HZ_LABEL = { year: "This year", quarter: "This quarter", month: "This month", week: "This week" };
  const G_STATUS = ["active", "achieved", "paused"];
  const P_STATUS = ["planning", "active", "hold", "done"];
  const P_ORDER = { active: 0, planning: 1, hold: 2, done: 3 }; // list order
  const P_STATUS_LABEL = { planning: "Planning", active: "Active", hold: "On hold", done: "Done" };
  const LEADS = [0, 5, 15, 30, 60]; // reminder lead time, minutes before
  const MOODS = ["😞", "🙁", "😐", "🙂", "😄"];
  const APP_TZ = "Asia/Dhaka", APP_TZ_OFFSET = 360; // Bangladesh: UTC+6 all year (no DST since 2009)
  const EVENT_MIN = 30; // calendar event length
  // v4 appearance: scenic backgrounds, greeting, accent, text size.
  const SCENES = ["dawn", "morning", "afternoon", "evening", "night"];
  const SCENE_LABEL = { dawn: "Dawn", morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" };
  const SCENE_TONE = { dawn: "#5d5263", morning: "#1d4a6c", afternoon: "#59606a", evening: "#27313f", night: "#060c18" }; // status bar colour over each scene
  const BG_URL = "bg/{n}.webp"; // background image path; {n} = scene name
  const SCENE_THUMB = {"dawn": "data:image/webp;base64,UklGRgYEAABXRUJQVlA4IPoDAACQGwCdASpfAKsAPsFapU0npSOiKjMaqPAYCWVt6zAM65Epf0GbsmzdOWKjWStYNy9H/9rioIY0GRhNNby5/8Oamb07S+HAPBPMiHV46skhltPwssvOQDM/buu8RVpnCyE8O217d69RbQumqCRZwinybhZ4Cpp7ohF51OeftfJ8kswKew4awTzy1e/z6Xs7J9iczHk+hGBqIA+QAu6bDfRQecNFxXOcJUWyaGQEc+pNsuKRJ+6/uK3qtW2bE0143p9YrUPqSrSkbesT99IIM6cYTzDIPyQriSSXW3NZYmdlpsDi/qAAAP7vSbjc5sA5j3oYBV97G0Hp5S+glMx4LfBoP99Pdn8INjqXDim8P3pQVd4Uqy6f3GYpJfF9GjCXkf/WnZ6A6G4TvFpTRJx3kUP8/VHYdMqbNEhUlSbgeHhpfS/jsBY63YMQn08/eKp0aXrGrQb7PlnuuBsiQ4qJgWDgBxI/S4m+Nbfx6Ip6MAWldEcsaCpjT2I4RhVi5Y+f1DQglWHSVy9SDEi6WvYlKJEmxbq0kZryIpqfN95Q69XivOBTkJZfc0E6J6KwssgREPqthAOAC+Ag9OlDvKlg7BMeIMklptv4MPuG0wr7foqe+sRzDZ2pe2Gkj2ivh4Hj1e+Joqz0sWF+VkRE0ukNKcAEkwI9bfBBfa2H2WYp5bHU11YkRSombMT1idO4Guro3kyRobmmZdKAmSWmuky39rvFk8C+TQGf2SsQ3hnqZwxDyxQASgGnwCJt78Col1Gb0541OLR4nHKhqfGf2VEOWol7URktqWyUnHKu82BiL25WAbwhTJmkYae/+B1oskHHpYntelWN5M0uysav8TfjjDJq7Yt5tQN02jH2rTzCgfRv1lL0ptVaNpryWLefelAJpw331JssTYSCUKzsb2WhLjnymSkmfo/Um4TTcUTYNpaeHeOsUKljja7a7GPxBov0CGqgLQnzc5JFaRm2pUtOITT/XbkCcchhsSjJ2bL4TvKRCJo+ayRRTnOUPCokTUMklNJEeKR00lFA3i4ur1/xVsOu0lDi6/Ce8EdiFG3uaaRXtUFDw0NUeqfCXl6XgG34LeKvJoaE/BH4PKlYM7rLD+pk6CozEhQvZs4cypFUjC/daHsoI0BFEKiDcTPJAePIPYr9QLehoqrWkqxNKElVn3sapE0SQQMuI+DyE2gaMBffHAdz5czy5xc9e/l+qTuWbmtN7VJD/Fzwf+wOUniWEybWrStqd1CUJnaa3vJXJ7F8eOKBqGFHugiecLakz4JzJ/MbM5Hy53FeBXxCpLrSQddWaD7pK4eD4ipkK4CEOHJQtjLhHxgcxICWf5xssiE5DRy7Y8xSNjUwAAAA", "morning": "data:image/webp;base64,UklGRmQKAABXRUJQVlA4IFgKAAAQKgCdASpfAKsAPsFQnUqnpKyzMHpawmAYCWIAwcRDFIbVeplJLxxs+sI3pQ3DvPQ6ctKWdKvmtCLtN7LvZPLmBiMmWU5y/jxffv/dT6y+x5TyQ0CuDBL//////xPvS/////zV7BhN1+nc12mim/fuOvBUINGP4sqoOtDViHDDSRqQVcMlfCFVlswNqNl38fhkaOfSnJtyRZa7xvjh2NATW4qOebdd8OtpF1wROeb87v4SR2tKudCxg+ZWAzzf3rvOBEYQC05I6jwP17q8swmSjxWvE58dV4p51yJ36BCozFw4eBicCmIAdovs6Q47M5UEgLau2lCBWsQJjd/1hghaUH0kz17hLDBYEpl6+hqLOI/FpO3WUmrR21UMasPeGt7kdlmSm6cIz67YHVIC4YhXmSWo1FkOViYrK+5tLkyUvKPE3N4jqOf/eU+MS9K9EeSW2hVhcUt+hPgA/u0gacJuCv/8zR2G4O78f/z8z8L/DD+DMguyO3QjdKGw/3b4wWGnt6i1ieoPaiwv+Knx/S5aIoB4pY0bEWFFqkJIrUIgSQPr+JMHJNxGNm0Zb/jPhCNHi0Ln/XCc+45YozUeiKjsfs7t4o49uxOP5nbrwMYPpueBPCYK/726u5Tn6nfhKBAGBwFf/5O5yoXtXccVY/LU/1MzP+gQwQrnE3PA+2JQ6witYj5xmYiu3uhfOe41xJr8RsnWJcWUIDnW3lE3vn2qfwHePA+twbpJMSAfG+iyqJL74jZNd4hqiwygo8m2ct/qPq5ZbWwmoCZhgsgqf9VptKQotUXnObj2LL/kgXwetHtfSxXnIgduLBYBONfT5esQX8XCEeusZAx+2eyVvR1AfvI6yxOEVpzrf4yXoZYBVM/A5obwzByJcvCEhnCwzv/5WRcDXG1enfO5gxhwdDOOA9qnpMn73I9JqWiXxXWRLyaasARe2Gg8V4LKhOZnldV0RRH7XWBV6RLQGaqFh89oY3zs7JGbwWqgGLtsDzYc4OuPGnLw+Fmtk8VMQaAsosSdN5ohqA/PwTcLN3u/SkjRZm8dImhuANC57com2GKI6GpSSba9xmFeJNhUimSlGGyhyP4qmm382xTyKnFvLSGaiTh6l5EIKR+SYWnpE4aDNREtFBcuCp5VBdOYEX7HZ812NTD/t5ZRqwuhS81Wy5HkHqMDv/4I/Jf4IHC0+qJxxBJRuHO5NdtE+rr4vKUtuvZR3TE8WfB59jtmBv+C+Y7mm3l1pc7W4xR1KH0SFlTqqfr/fhQlLK2pJO60u0mfZtfOb2CG5HLMp9aAR/6ewjvZOClluXxtrkazhmI66xeoofZlDdQEkEgW/IGR35gGYdEKDJGAxYHxoB+c6qgNEL9C+NtYswmB0oHgITjLwBbwsz6sR/QuwJsEE4skEMHD8Ptph6dMXFDuIUlLjoc0V105Yb8SdrAPxXfr+Mk54Be8UKSDXMqhrcUfU2jMx4YfSFHDcJgyR6/cRGQ1WzJ8Ojf1APe9VNQjYk+4kF+yU7/tgMPaaURJm1jKRKWWSt1fMwksVi3/NiKocKDT/I7DqmO1j5Dl/wJg1EmhBxSfhaOn1uvKZnuD5FoWPj6YnwKYCjT9aiPnR9+6evtfeObm1SdfW1EXtAPDeJk1aYV8qQpLhJBaJf22MEPb7CZ6TVUw5fXQbiZADTCPCBDXVf3JYD1E8WeNjWZtc2El352Agolb8+A0tCx+N3bLjGmkT6JqyLsSqqfzbfrU6bLP2phlPtxSGrvnIg2NMFxukYD35HrXc8kWfMZNigpfjBeFmjX0qS0PEXQIcKPWAdD0zMivgCPgGJpN0sbiPppC/+cnO/b3zKtSWnazXDBGkRSZXSYcweTPFfWdpupv7uRGpcJYqesci3wQmvXzrqY1VfoGUgxTP5N1GVpg5us4z1UYioneZ+fYaJyUHNv/RmD6Vldj3/oYpXH6eNraaJTQrlAunrYsqntuqpVaJarNRSR39XWy0RvVC3ebl9jVpAbBZo+sIUCd2pQPbI2Av0HKOv75zv/XfnmVZ+OxwRG4zyjgbfHUYtkImx/e0uHnhP7FYzmvVdXYnM+i+DRtv8++VpJ05MXv7XFN3PyWH2ODI70TSRYjom9bf7z7Sltw0ULsZvU/eN3MjqIdx6bAdV5Yt+cLTE9bzuzlyeLe29u8BLnFAGP+pf/sF5Bk++Tgz5rKHvEyaqdaNPRVz7Z3CR9R/0WzS1GvuKQS6lVWK+JIPmqQVDCxe2eCH4M8YuuTJBQ8TCGXpRmpnel+0xcZ5cqXfaj6C/3c2poEYkzocIi4WHwuikwGIpe/5UHgqhNCuSZZlVI6etLaZshvj1ZrXQIAg5HzTT7a1HIDiA+QynS+q3Eu651LxT2GQ8rCwwMJfMMrkjf17JpOtXyWaoDNjACa8NmlhrWXq7DR5HbVwpJRjfXz3IoBZUCcC21SXpqf/MoUiZ/BiLI+kO0AWGXws/9KBpMO0RQxJE4m6tn07e2G/KjMgUNTtYFx5YmzG54JV10Ru2qgqnBb0e0SxslPJ9DsEFP+9FRN7k/zouxOXAJd6xt00ZXsTS0xEbvMn99oYhWgfjoHXkVF9qaj5xfNRIBzx+y3xF/MuPajE9OK4Ko6VfHegGGmtMVGmaTNTeyHJkLEhH23Xp57pR4th4uYFrC2hLM8NMaSlEQwmp8vZaHE4viF+okYNjuyLzUTKbaBbl3GpY7vwuvcrXerZ7qtv/KS8Ta4Kj27yljZHwwcLbvI+HT9EI/GemXuSfI23e3rhrRj9ZXJ+21A6KWwAm7FJQ+MKWApaxZsEisVc6pdJthn4grJZG15S9vIQskasaqnqPwBHoW4Wk6eF5wtmX8KtCjg7uxoqvQ2IxajLcoI5IdhjGPI/ztDNeA951IH/WHRVSTU9vAn6uRlDMEP9Urx440ol7lHngXbmt2q+2/FNHG1DUmA1u/K2lcAJHyPBs8DzETiqeQaKNJ1J7NRW8+eJpr8/2O9Y0WXNMbAdLGk7lUOm3nMyPV/YychWAuQV+LfCeZPbztVZzbYYT3EOPX4NgOVoUupiOqEm7w0zalPXpWUEuiBUGiQJQdNEdKDTdocWSiJ7B6djvjybQ4wwEDUbH/G6b0Hpm9d8W+AVGdH7TalzldIBU9iyqkjSgbkTYZYKN9q0O3ITd7opiLTep52J6hRACp0SHCNh2jv5GjrKlx7OvI1hnB5IN0f5sMZBatlc0G1DNCpdRuMtUdJDd6uhWFTBR2RRf3m9owTAoTGcynj9egEulfoxCuWXxDY1XuR75ObWeXVHUVEjdvKC5nmig0T8AdnDRTsIIKeIVP7DkfMiZdj7/gLl5eC67h3OJkAaEOCFAxCMcYqvDZoxPhxwd+IL5GIyKLgYlDtS2NLlUVm7xaOjln8d/aTPdE3gzUZVo6Ar2U+U67UwRz5LPekablhnVZJWk/UF9SdAOXcLdVgwCQ8JTClzoa5umeiGnPAH5GRR9kA6dCaXGFcVO7M8G4TdlLZmhzDIMYB30Ho5+KiGCF484/T7L79BXWj9gAAAA==", "afternoon": "data:image/webp;base64,UklGRgQJAABXRUJQVlA4IPgIAACwLACdASpfAKsAPsFSpEwnpKOyrRTLSlAYCWMAxJSqTOxf9O/nsEbtN2jJ8cvL+T1/zS6le6yaCMT05UX1NvrCOhqQ5MLPMczgLRBWR6JgVh1/qsNAKJTk3zxRrW6lOEoy8V0To7/j256raTL/7TP4Q4evy7HMFv7BK40EfTlsoh6O2YKpCm6q3xNoNbEYLXtriKsCzzQrRGT8FAlju0hAVf7C2Nv/y0uHBLnVmpq7qAzMvI/CfJhRZAGG0frb90Ziu1uLl84lnmdB8o2WoC89G6J0oQSIhpP3XS5zFZWOng3KkNeaQCZY0ISpZYiYsmdsJlX/caiTB9v8xjBz/HJdjFoJNr/UQSoUiUmIhgulVQNgtiybhnOHl1paenCTwCN/EFZ9CU11W0nZMker5/ySkP2BEX0uDhp4p7DHOIPLI4eEAjHPI+9rYnCHICJHyQZWbl2MkiNs/x0y/AMsl/rJS1v2nvA8ApXN2NM+EMAA/ufNKLSM1cQ3TxtaETWzD+dZ7g/X54X1bMScuDn1UDJrvlTt44Aj+DNP2HkuzV4NwdYfAaiaT/jRvkJcpU/XotloBnK9Ahlk2I2Inh05SNr9T+kt/prwXYN+IUbbKL9SI7/AzXcPugIRDrfd8N+jrhbGfHWaTolgoQL2PiMD8vEHuWlNxLwEi75CCwqQIu2J4XB72+P/4ETXUwET/pcY18YNi4HSVqPAirqWuDioFgK1fDi7xoDVsZHvZro4wj+qye7H0BfPffWbVDJIHHXGjv+RW4QEEVQ8oDEOE1DmOyH651DEE3PNqNtTfKbXvr7MUl4DqICXWRckEM48I0xG6r20LP4U36Lywwon+rYc4Wxbz2M368kkElDlMyqzQzXrZyzIyp651esDOe5LEFHnfSc7sOSj4P7KWjL8HnKpK3Bnp+kyyXY59+WIbRLfJtp3NV4US1dIJ3K3NRmr/YR+PGKPlP5U+L6V9s6Y2+uqD+CH0YX1urN+B6QSpHiH+/xXd3+boubmZVHcmhKKSkvP2SN6uham2t3RfIqoBn3ocQ9jSz/OoWTPh94Cq4o06SzVG0HRYdJDhQhGZUyAMQ2A1TrhjBV1OVdL9iAfAd20VEeyFR/2flrAZxuzoR1HeUFVXa1S82e2i9vpdy+IdonyLGd6srCPZdTBi1awpdTa5ISdD4YlomGTALxT0oO1sZDxiAHfNJqi7BsaS/Y9LLB+DMlukQLZWcPZCBGwypqDpglXCU5V1/y6y7ZiNnb81VdQ6mUZ3ddt84OBrL8P2N9BiydLYOyTCU5gQBInadH1njSWGKjOBOGdE1TrRpWmCebVv4BYDd3z+gKVoWuKufQtkzZ2/F/zvumtU6TxTw3fGe01twptdHo8KACFw0d/T7e1L9+jJGKStdbDPuGeBfWZ93VRMeRDoBpkY/EZ6AjLAjxmJwG7/1oPVkvPAEI52bJgEuCNDe3OagZGTPhAo8Z+zjqRbKtkYb4w7Nn1drL6xNt/ZvPFgeybJ2Padkqh8URKk+bhbIo/ZOJ1LRSRGb3NsVvmE4RZM6uZByuehWhWsWy6+v45way0s6LXvzwHZkyr8B3TLcD1iQvipXrVhZsQu3sYw0oaYvqVXyAVsdU32TlfrUnFixtz3zqLLzpuIAIYmJZYpkFPQqVabK+VbCU0hmtnKbQVupx8doCPWx+K3WpB1Ku2q3oHK3vgxV39RSVi9YP95qdZ5hXz7A2+kABoqv9RpHuPQrFO0dsXSkwWSIIXOUf/JwfUrFq3vY/rhCTIBcu4Nh2rY39Rc/8UPUNNUnJ1rA6R2wdMHdRqBjjd/UOszjDR4Z6VV3DOQJxojdPWplYB1895ypY6QTTAqQKCPVVYJIXlu6/AYtrk/hOIk5Q8A5SZhtqJ2FgpFysCIcy0AbdegsMFmKzqjhjwNRLJF6BXa4tVfVg8Gk46hZ+YQzblki2yD4pmrTbONBK6wGYQ+zwH45nfrKmE85H/1gx5YM8OAkppSPgRSu98uw/hpiX6CCKo2137PoEO6MUhIZSERq6Z2iZKL4US+OajMMk4uZlUcPuhXueUzHts+emxxag17ZzMDAzZTbOZn9FMr8XxkqTVoc4wj1QSPG/9bsV/MhWQHSU0VK6uigGKC4JA9acZ9x4R7P43pHeGy9Fb8uz55mdjYHsLWeiya7McqAwrfZTHUJ04m8lJGzzogC+4pxG9Q+Nbg/Hi786fqFNdIX+TXGYdbG4TAhXyOoBM1ASiBRa3WpBDgx9VYzUmxzehy60DN9x2hGXixy88vSvw5d+7fCRtFcvWP82eQDRGgdEXrvu7BHGIfX7iNITeMtJhY2hnt9uoSEOJTMtaUuAy67uRZE3FTpL79FVHAW9jlKzKDkOYxF/8c1NDVpaqtf3vi7VGmek6NdI6JI6PXuX+BRjMGZXxcJRb8HhyHy0veRfRGxKG4iMyYrjhNJpVSGJP2S34igsry2WVUm0sOlYA2aTyO7hw+jl3D9bCRnZ3M32awz7qi/BoL0sEcrKHS4ueCwb0uaxNAgaiOoVBVw4/0yDmJNRQ//JDS3cn4kRvCQbBjolVid9+0qApDSE/DImWFEEjP6bPNL/PV0gfZQPEjkEw4FSEM5jI1fMLpuaCvx/SfXi2by+4u4ptJ7a7xk8Mcj/Jb+O5ry87rsUI86oVuyVj6skeJ4wh8vb/9uAjeRcJH66m/p/RRU7Y/eTUyVfgdd9YCy7iSESYLPgf59aFsDhbN9ejPAsk91mewmu4klWoJ4hBc0yG91L/7Y9vI7HrTc4vhWULDtb1HHWOGhg/tQdQwnzUee2ScPld1ETgaOViODm/udJHkw26+fy/SAPd2xlnML+JN74WYJihuo7SSLXjcZmD83wOePLC8/KJYncnfzeOETquZzGjnPCVMogkdllbpFrW+mlTWjOfKWqP8mKcx1kwJwh/nvmITsjWk9a6SeW2ypdn15GsFhmqDY6S62AfIOWT1Rgh570ehVFU9nazYeLOhe1cxQ76Tr+WYho/H6dCzSOucQqW8exK7XjOIYa0lq073fD6TdeM4kSqrwxUmIttlgZwAAAA", "evening": "data:image/webp;base64,UklGRqIEAABXRUJQVlA4IJYEAABQGwCdASpfAKsAPsFapk2npTg1KTUaOwAYCWNtyDA7gc1GUPx+LH6OkOwrM8RTTcsxz/YPRww1P71shNHu835KxYqPEJ+ixuWXQY3KiiAm8GLc3p3Ki2n04eVnqje6U7VUF2puPQiwWZ3U83EKyY3FMin8shM/OH6yIQeIHnxqkoh0Nas0kIor7Ajytz0nK8FVj3ASTWQF035WWwTOyxVhfXHB1Lq6ZgvJ2Q4Zj0freyxZjIySFPiNuyEgdKq7qrLJ++KCLAX5WJBe1hfxB0U0tg3PbfcbChtmqI8krsr7xR2/AAD+7lSO+Klwa2M+H69hOau7dc/wnDUdYQxZuq4fii5fah/JIPxknwm25M67HgJHUEEz5vNlZsi9LtFrtQ6U4ce8fCx2Dh5RhYh9WYW5ayumn2WO2f2rqREEuYU8tZmHXOjwFkathkCQAk7qf3T2ElZ6n/7P/vj+OoK8NnhVuCs+O2l9QDa4iqNHtvxZ00bImHIL5ZLrSPkHCOfUAaCwfCtZJzTyhjlDZABfAyPawpH0+pf3LenX+4wIPOKCV6NMUhtBJI1irIoR19lcWYz3I4ZN4IHV/DvHp+KkLHnqjqC0SpvVx06IKYJccKTrMNqUfkw3GhMfE5NUV3dU775pFl6bt61pxdNq8YZAyhWD1NErx/q+pK+YZE48iOVRAxhYqowNL0yjlIJQpIq4UnhLI7l8nGKUdA+WGH4ydWfGwhrJNbw75cSx7HV296g8vUXc+HJUh+iodMB523hb8T51+9WIv1t/tNtKB0Bk6aLrqMWEt6JXNjpWKSM805eS9lUlQrRe3WRTGCnqBSvJ9w71OfJKpnAy1sRppA7wfzhSTJ6PWx/bGfS8rUFpMDT8JBTjRqmarpOChWX8IGayjfNWu+BwpBLsmxgtrlHhHjSJPEEZok9HzwePUVoIptrcClpm3BkqVSzKqkNs2U2czYDP8YB3WrfrUUAS+RmBKrqSPbo48h+WDq6Bhh0FBPaqTKL4fvXB3PFdmMzymmjUu2LccU0e3XxYL43soR0QgkazDN3I0RGCAlVfgmq1Zpta39pGRFs6hg3lGEEzVp6jx2m9jjt2nnqNWVL+Fddh2ScHNpgYATttbGRcP2inBnG6mvRqZU3b3UKmgfkW4xjOwqph10/ftTG+tjJUMS9fdOGbGisD/5JWTobefu98YAikmaH7kB9bPzsKqXWOYcXfEoYJD5apI/ZfnONn/4A9vfsN/wf9N+eVCO5ZPYRfMgxs4v1a0aSV00BwPeJhxD33vnQXVOY1XDtPA6+R/nUOleU4cg0JDnPALNensATfuVNdHPdB82iZpZa8hm+b6IS5rwZ3WYQ34SuAPUqq5IaNZ/Y3Ybfzx3JH50iKmYlCxHs+aNkiHJop3x2qgFQ0IpHXgjRGIVJ9L53IHW/P1jofAu2U9dAh9But+DjBYM3Ic8GRk1M1D3CiAPYt794Szb2ykkWmqP90Bm2pGAzAahpFaRiote9xwuXo+SgVALOmz3J8CrgVAGEorSW1LGGDYuBP0tBpwvkn5kr7ONN4lu1usE/EyOmuZwAA", "night": "data:image/webp;base64,UklGRowHAABXRUJQVlA4IIAHAAAwJACdASpfAKsAPsFao02npSeyKThqukAYCWcG+Bs2Fe9X+lEYs47alHv7QKChV/d2GoQXXQlcRya/MKS+ukm+CnaEszCLLCqS7d20u85lcOZxIF+CeFy7JTVF11KbFTobvIrDmF/+Gcm9/gt2d45Dqfp+zPGSx6gF6pcdVCtbiQiJPdI0T6kMy3Emf4JX9X2ltnO4KCbSUh+UQaT+1FVoXpC49WrcG04IUosOD8U4shYOhu1mlUCpW7b9BQDwe7SxWFPFjP8lu4I7H30ghMcz4fPjKihjMf65OKxupfT5Wd+sZGFZFKFrUDvgP79lfadjHPPojJQtxzc+LSmBqof7W9p5CT9ZO7caHZgtbyx1Vnun+mavD4Sbn3BtAAyDISOMOwgRAh5KRJ7AAP74LiU2Zumwqc1ZPGgt/9Stv8wzv1Yve7tL5nvuTd4J3ciSdGcq5/DWmFiJw4p65ac4PDFB7dyOslzjhUHQGZoDmoPbHXvkBcss8894jh/ozGGsXfdvEw9yp2HSMr4znxFijQYUE0U5/74Xwibiy2cdht3e7DiQ+VjM6mwq5d1TyBnBipBN1kW95LOK6Ton9MlVDMXMCWdVPFmDXvuHDDhPRviFBqrSEgu6nH4lpwzVeljtE/qGp2DyQEBwEx7Lsx1j5Oh5t6efwcXjkx/gewjMfBm29cgFt+oeabNjWtIySJPjByGKPvg5yjOYThyd8P/wX9OFOvq/LlnoFFIrdz4523qIWKVxOBQVMWTiKMjLwrFBhwiHo66E1XkTk5mmoRay5673ysUUtBRnz32uovDLZlCxAH4r4zGNVhRzPL15ykB09Xu511ajvPzJFgs4EH9V5uSiSORq3mKQ2tqWplEKtvSFD2t/iOJUdtBrft/kkPYLiX2pk7qomT8vzCalceIVXsDCe4/36zQnxpR5+MV2/UN5SfdA7xmu4iKtEVHx+DaBudnhax/stGT7Nx3HLEAaCb0KPIYDT7GAr95VEsjIOs9a+LxlGwfxzXafPhyE1vybCSKFSe9fPu/DpSHmexk7foKm5Wpkoufp9njKDqarOxn2cCA9bvWZlI2o6F9j9zWECOjYXWHHcQJv5IGWS6xyzeUlniTrPvHTu8kPCzIW9HvEj6Qx36r6OdjEpW3/oqz7IjsnbzNj6csct1MlC7dnAgzTlt9LKl7elpdvyF2unD46wOMFE77kpPH0rKtnUL3JckNhHEKtt1YsUoDzbarN1IGqOzptHCW73WpK6s92YItvPW0x+TfK1gNTO6JdTsCtCobQI9TaiRIXdXPYOBulyEgEXrJOXQPXyIRQ+a1C9Bs3OcFf7KCs+Ezc9Fw8CK38AwH0vMti4/dMD4a6wu0tL00I9rYClYzY9BgK9tek1DhVByFvgSqn76utVw1gITucdXQYlumF0HNbEAeOc6Fp0Ethv5mmYBU8GnCNWptddX6Atk20qiB9uIB2aW2dRYZMD1vD6AJj8JyWQp1s0ZQ5gyxZYXEBaQ2no9UmNFp7+dxis8bmpDjXSvDumL+s6y+BizfuqB+P+QqZy4KWWUwnLGlSIEJ196k+6Xj+d6aMpvU+FJUyh2y3O932koF4xnfrCdlTNJghJR9QLskc/ebjb9wFAh/IQi9wEc3/hKThYz60+pOiLAijLLdKZc5Vr/6OyxciEMqFuC49cbmutQoOwm8Ri25SlVWtXiOWd1UDqKL4PcoI7pNr5XNVmGyDg8gRrjojRvH18vSBd7gUr6lbIERTk0z8s2l9S3UaPGahzUtcVAcaLlSVjIqAL8wGl9jznaz+7T+DQGLEyhS/NHxj4ZrZmZPMSgWDxQ80pQPlIbto0cuSbCh7pdo/Qx7WC95d2A7PuYVvd+K+5aiJDo80YK9lJDnKyTu7NDqxEiRdIdxFtFHr1Lc1pVQ772stC6MFLaStkSv6zZti8jJ92Etk46/LjtLONG1nPnnFzDuLCj/GxrrmE1NTy9MV1V0keDr5HLRICwcIpqeTgnkK/eUGgrScKxGaLG8Wkm7CG6smXeah1s0O14YZzLcI9v8poAd6kK4bumWNB2/lUPeV/rr37r1KQOZ1lgtNIKACPg9bmkei6/rmkrshFo4T1Gc0Wu/e9hcAg9Au2kRq7rSLMmHHqm7B9u7mtaNjxYzHrsl0SMc1V2FQFWCMeuGCF9FuX+UCPZPME5uhTTDEAy/8Wlm3WZSw22zESJV0cL7YHTdsPXZDVNVG/DvzCxCkKQh99HDSS61kKTQohF1faGxBuCfSeKp6w7BtvfpMhCtHtUF27B9UNYWS9HLPws2YOXaO3Ap0ScRg2K4OrHPqKFhDIeFGdpUceZLS1qtWuQ4h33xGFLKrxopkJ3QLBMf1iDREUY0CXSws+rpRbOdsFx2Y+2k7UoWxMskADgPxrR6rVzxayZtr3ruupO2NWSshCINE0vtHuVWbEDktWyShRyNL/mDmJOhJSB1QMsb4enH21gpjFb8vDOME8557ROcuAaQ4x521sg+Qv2fSZ/iCyQiWcBk8BP8ASSvmSjdA64Jjp0e2oTUv51BqAfMyBRhUEsVbRZpgAAA="};
  const ACCENTS = ["green", "blue", "purple", "rose", "orange", "teal"];
  const TEXT_SIZES = ["s", "m", "l"];
  // F12 (14.13): a new install starts without a name and is asked for one. Installs from before 14.13 that never
  // stored a name keep the old default greeting (written into their settings once, see "Settings" below).
  const DEFAULT_NAME = "", LEGACY_NAME = "Hafijur";
  const APPEAR_DEFAULTS = { bg: "auto", bgDim: 25, bgAll: false, accent: "green", textSize: "m", name: DEFAULT_NAME, salam: true };
  const GREETS = {
    dawnSalam: [["Assalamu alaikum", "A fresh start"], ["Assalamu alaikum", "Bismillah. A new day begins"], ["Assalamu alaikum", "Fajr calm, clear mind"]],
    dawn: [["Good morning", "A fresh start"], ["Rise and shine", "The day is yours"], ["Early start", "Quiet hours, clear mind"]],
    morning: [["Good morning", "Let's make today count"], ["Good morning", "One clear step at a time"], ["Morning", "Top 3 first, the rest will follow"]],
    afternoon: [["Good afternoon", "Keep the momentum"], ["Good afternoon", "Halfway there, keep going"], ["Afternoon", "Steady wins the day"]],
    evening: [["Good evening", "Time to wind down"], ["Good evening", "Wrap up and reflect"], ["Evening", "Finish light, rest well"]],
    night: [["Good night", "Rest well"], ["Good night", "Tomorrow is a fresh page"], ["Good night", "Rest is productive too"]]
  };
  function cleanName(s) { return String(s == null ? "" : s).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 30); }
  function normAppearance(o) {
    if (!(o.bg === "auto" || o.bg === "off" || SCENES.indexOf(o.bg) > -1)) o.bg = "auto";
    const dim = Math.round(+o.bgDim); o.bgDim = isFinite(dim) ? Math.max(0, Math.min(100, dim)) : APPEAR_DEFAULTS.bgDim;
    o.bgAll = o.bgAll === true;
    if (ACCENTS.indexOf(o.accent) < 0) o.accent = "green";
    if (TEXT_SIZES.indexOf(o.textSize) < 0) o.textSize = "m";
    o.name = typeof o.name === "string" ? cleanName(o.name) : DEFAULT_NAME;
    o.salam = o.salam !== false;
    return o;
  }
  // Time-of-day period from local device time.
  function periodOf(d) {
    const h = d.getHours();
    return h >= 4 && h < 7 ? "dawn" : h >= 7 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 20 ? "evening" : "night";
  }
  // Greeting for a moment: { period, title, sub }. Variant rotates daily; sub reflects today's progress.
  function greetingFor(d, o) {
    o = o || {};
    const period = periodOf(d), name = o.name === undefined ? DEFAULT_NAME : cleanName(o.name);
    const list = GREETS[period === "dawn" && o.salam !== false ? "dawnSalam" : period];
    const day = Math.round(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / DAY);
    const v = list[((day % list.length) + list.length) % list.length];
    const done = +o.done || 0, total = +o.total || 0;
    let sub = v[1];
    if (total > 0 && done >= total) sub = period === "evening" || period === "night" ? "All done today. Well earned rest" : "All done today. Alhamdulillah";
    else if (total > 0) sub = v[1] + " · " + done + " of " + total + " done today";
    return { period, title: v[0] + (name ? ", " + name : ""), sub };
  }
  let saveWarned = false, toastAction = null; // declared early: used during boot
  let saveT = 0, dataRev = 0; // v6 debounced saves

  const QUOTES = [
    "Indeed, with hardship comes ease. — Qur'an 94:6",
    "The most beloved deeds to Allah are those done consistently, even if small. — Bukhari",
    "Tie your camel, then put your trust in Allah. — Tirmidhi",
    "Allah does not burden a soul beyond what it can bear. — Qur'an 2:286",
    "So remember Me; I will remember you. — Qur'an 2:152",
    "Take benefit of five before five: youth, health, wealth, free time and life. — Hadith",
    "Begin with Bismillah. The rest follows.",
    "Small steps every day add up to big results.",
    "Done is better than perfect.",
    "Focus on the next right step, not the whole staircase.",
    "What gets planned gets done.",
    "Discipline is choosing what you want most over what you want now.",
    "Progress, not perfection.",
    "One task at a time. One day at a time.",
    "Rest if you must, but don't quit."
  ];

  const TEMPLATES = [
    { id: "blank", name: "Blank", desc: "Empty page", color: "yellow", title: () => "", body: "" },
    { id: "check", name: "Checklist", desc: "Tick items off", color: "mint", title: () => "Checklist", body: "- [ ] " },
    { id: "meet", name: "Meeting", desc: "Agenda, notes, actions", color: "blue", label: "Meeting", title: (d) => "Meeting – " + d, body: "Attendees:\n\nAgenda:\n- \n\nNotes:\n\nAction items:\n- [ ] " },
    { id: "journal", name: "Daily reflection", desc: "Gratitude, wins, tomorrow", color: "lilac", label: "Journal", title: (d) => "Reflection – " + d, body: "Alhamdulillah for:\n1. \n2. \n3. \n\nToday's wins:\n\nWhat I learned:\n\nTomorrow I will:\n- [ ] " }
  ];

  /* ================= Small helpers ================= */
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const fromIso = (s) => new Date(s + "T00:00");
  const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  let clockOverride = null; // test hook: fixed time for logic, scene and greeting
  const clock = () => (clockOverride ? new Date(clockOverride) : new Date());
  const nowMs = () => (clockOverride ? clockOverride : Date.now());
  const todayIso = () => iso(clock()); // always fresh, never frozen at load
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const catCls = (c) => "x-c--" + c.toLowerCase();
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/, TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
  const mq = (q) => { try { return window.matchMedia ? matchMedia(q) : null; } catch (e) { return null; } };
  const reducedMotion = () => { const m = mq("(prefers-reduced-motion: reduce)"); return !!(m && m.matches); };
  function mapCat(t) {
    const k = String(t || "").trim().toLowerCase();
    for (const c of CATS) if (c.toLowerCase() === k) return c;
    return OLD_TAG_MAP[k] || DEFAULT_CAT;
  }
  // v7: only after the user has interacted (browsers block and log vibrate() otherwise, e.g. reminders on open).
  function vibrate(p) { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
  /* ---- v5 period keys (day 2026-10-10, week 2026-W41, month 2026-10, quarter 2026-Q4, year 2026) ---- */
  // Week start preference; settings may not exist yet while the store is first read.
  function curWeekStart() { try { return settings.weekStart; } catch (e) { return 6; } }
  function weekStartIso(T, ws) { ws = ws == null ? curWeekStart() : ws; const diff = (fromIso(T).getDay() - ws + 7) % 7; return addDays(T, -diff); }
  function dayOfYear(s) { const d = fromIso(s); return Math.round((d - new Date(d.getFullYear(), 0, 1)) / DAY) + 1; }
  // Week number: the week (starting on the chosen weekday) belongs to the year holding its 4th day, numbered
  // from that year's first such week. With a Monday start this is exactly ISO 8601; Saturday start: 10 Oct 2026 = 2026-W41.
  function weekKey(T, ws) { const mid = addDays(weekStartIso(T, ws), 3); return mid.slice(0, 4) + "-W" + pad(Math.floor((dayOfYear(mid) - 1) / 7) + 1); }
  const monthKey = (T) => T.slice(0, 7), yearKey = (T) => T.slice(0, 4);
  const quarterKey = (T) => T.slice(0, 4) + "-Q" + (Math.floor((+T.slice(5, 7) - 1) / 3) + 1);
  function periodKey(kind, T) { return kind === "week" ? weekKey(T) : kind === "month" ? monthKey(T) : kind === "year" ? yearKey(T) : kind === "quarter" ? quarterKey(T) : T; }
  function hKeyOf(horizon, T) { return periodKey(horizon, T); }
  function validDate(y, m, d) { const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : ""; }

  /* ================= Storage (localStorage, or memory when blocked) ================= */
  const mem = {};
  let persistent = true;
  try { const k = "fikro-probe"; localStorage.setItem(k, "1"); localStorage.removeItem(k); } catch (e) { persistent = false; }
  const store = {
    get(k) {
      if (persistent) { try { return localStorage.getItem(k); } catch (e) { persistent = false; } }
      return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null;
    },
    // Returns false if the write didn't reach the device (memory only).
    set(k, v) {
      mem[k] = String(v);
      if (!persistent) return false;
      try { localStorage.setItem(k, v); return true; } catch (e) { return false; }
    },
    del(k) { delete mem[k]; if (persistent) { try { localStorage.removeItem(k); } catch (e) {} } }
  };

  /* ================= Data model + normalising (load + import) ================= */
  function cleanLabel(s) { return String(s || "").replace(/\s+/g, " ").trim().slice(0, 40); }
  function normTask(t) {
    // v6: a time with no date means today (same rule as quick add), instead of silently dropping the time.
    const time0 = TIME_RE.test(t.time || "") ? t.time : "";
    const due = DATE_RE.test(t.due || "") ? t.due : time0 ? todayIso() : "";
    const time = due ? time0 : "";
    const out = {
      id: String(t.id || uid()), title: String(t.title || "").trim().slice(0, 500),
      pri: normPri(t.pri), due, time, tag: mapCat(t.tag), done: !!t.done,
      focus: !!t.focus, rec: REC.indexOf(t.rec) > -1 ? t.rec : "", notes: String(t.notes || "").slice(0, 5000),
      subs: (Array.isArray(t.subs) ? t.subs : []).map((s) => ({ id: String(s.id || uid()), t: String(s.t || s.title || "").trim().slice(0, 300), done: !!s.done })).filter((s) => s.t),
      order: Number.isFinite(+t.order) && t.order !== null && t.order !== "" ? +t.order : null,
      doneAt: t.done ? Number(t.doneAt) || 0 : 0, created: Number(t.created) || 0,
      project: t.project ? String(t.project) : "", goal: t.goal ? String(t.goal) : "", lead: LEADS.indexOf(+t.lead) > -1 ? +t.lead : 0
    };
    if (out.rec === "monthly" && +t.recDay >= 1 && +t.recDay <= 31) out.recDay = +t.recDay;
    if (out.rec === "weekly" && t.recWd !== "" && t.recWd != null && +t.recWd >= 0 && +t.recWd <= 6) out.recWd = +t.recWd;
    // v6: every instance of a repeating task shares a series id (goal/project progress counts a series once).
    if (out.rec || t.series) out.series = String(t.series || out.id);
    if (t.inbox && !out.done && !out.due) out.inbox = true;
    out.mod = Number(t.mod) || out.created || 0;
    if (time && typeof t.reminded === "string") out.reminded = t.reminded;
    if (t.spawned && t.done) out.spawned = String(t.spawned);
    if (t.pinned) out.pinned = true; // v7
    if (VERB_KEYS.indexOf(t.verb) > -1) out.verb = t.verb; // v7 quick-add verb (icon, follow-up kind)
    return out;
  }
  function normLog(l) {
    const out = {};
    if (!l || typeof l !== "object") return out;
    Object.keys(l).forEach((d) => {
      if (!DATE_RE.test(d) || !l[d] || typeof l[d] !== "object") return;
      const o = {};
      Object.keys(l[d]).forEach((c) => { const n = Math.floor(+l[d][c]); if (n > 0) o[mapCat(c)] = (o[mapCat(c)] || 0) + n; });
      if (Object.keys(o).length) out[d] = o;
    });
    return out;
  }
  function normalise(d) {
    if (!d || !Array.isArray(d.tasks) || !Array.isArray(d.notes)) throw new Error("bad");
    const tasks = d.tasks.map(normTask).filter((t) => t.title);
    // v1/v2 tasks have no manual order: seed it from the old sort (priority, then date/time).
    const max = tasks.reduce((m, t) => (t.order != null && t.order > m ? t.order : m), -1);
    tasks.filter((t) => t.order == null)
      .sort((a, b) => rank[a.pri] - rank[b.pri] || ((a.due || "9") + (a.time || "99")).localeCompare((b.due || "9") + (b.time || "99")))
      .forEach((t, i) => { t.order = max + 1 + i; });
    // v6: give v5 repeat chains (linked by `spawned`) one shared series id.
    const byId = new Map(tasks.map((t) => [t.id, t])), kids = new Set(), rawSer = new Set();
    d.tasks.forEach((t) => { if (t && t.spawned) kids.add(String(t.spawned)); if (t && t.series) rawSer.add(String(t.id)); });
    tasks.forEach((t) => {
      if (!t.rec || kids.has(t.id) || rawSer.has(t.id)) return;
      const sid = t.series || t.id; let c = t, guard = 0;
      while (c && guard++ < 5000) { if (c.rec || c.series) c.series = sid; c = c.spawned ? byId.get(c.spawned) : null; }
    });
    // At most 3 open focus tasks.
    let f = 0; tasks.forEach((t) => { if (t.focus && !t.done) { f++; if (f > 3) t.focus = false; } });
    const notes = d.notes.filter((n) => n && typeof n === "object").map(normNote);
    const log = normLog(d.log);
    // Completed tasks that carry a completion time but aren't logged yet (older data) count once.
    if (!d.log) tasks.forEach((t) => { if (t.done && t.doneAt) { const k = iso(new Date(t.doneAt)); (log[k] = log[k] || {})[t.tag] = (log[k][t.tag] || 0) + 1; } });
    // v5: goals, projects, period plans (absent in v1–v4 data and backups).
    const goals = (Array.isArray(d.goals) ? d.goals : []).filter((g) => g && typeof g === "object").map(normGoal).filter((g) => g.title);
    const projects = (Array.isArray(d.projects) ? d.projects : []).filter((p) => p && typeof p === "object").map(normProject).filter((p) => p.name);
    // v7: payments, Archive and Trash. An item lives in one place: active copies win, then Archive, then Trash.
    const bills = (Array.isArray(d.bills) ? d.bills : []).filter((b) => b && typeof b === "object").map(normBill).filter((b) => b.name);
    const live = new Set();
    [["task", tasks], ["note", notes], ["goal", goals], ["project", projects], ["bill", bills]].forEach(([k, a]) => a.forEach((x) => live.add(k + ":" + x.id)));
    const archive = normBin(d.archive).filter((e) => !live.has(e.kind + ":" + e.item.id));
    archive.forEach((e) => live.add(e.kind + ":" + e.item.id));
    const trash = normBin(d.trash).filter((e) => !live.has(e.kind + ":" + e.item.id));
    // Links to archived or trashed goals/projects are kept, so a restore brings them back intact.
    const gids = new Set(goals.map((g) => g.id)), pids = new Set(projects.map((p) => p.id));
    archive.concat(trash).forEach((e) => { if (e.kind === "goal") gids.add(e.item.id); if (e.kind === "project") pids.add(e.item.id); });
    projects.forEach((p) => { if (p.goal && !gids.has(p.goal)) p.goal = ""; });
    tasks.forEach((t) => { if (t.project && !pids.has(t.project)) t.project = ""; if (t.goal && !gids.has(t.goal)) t.goal = ""; });
    const lists = (Array.isArray(d.lists) ? d.lists : []).filter((x) => x && typeof x === "object").map(normList); // v11
    return { tasks, notes, tags: CATS.slice(), log, goals, projects, plans: normPlans(d.plans), bills, lists, archive, trash };
  }
  const emptyState = () => ({ tasks: [], notes: [], tags: CATS.slice(), log: {}, goals: [], projects: [], plans: {}, bills: [], lists: [], archive: [], trash: [] });
  const numOr0 = (v, max) => { const n = Math.round(+v * 100) / 100; return isFinite(n) && n > 0 ? Math.min(n, max || 1e7) : 0; };
  function normGoal(g) {
    const horizon = HORIZONS.indexOf(g.horizon) > -1 ? g.horizon : "year";
    const due = DATE_RE.test(g.due || "") ? g.due : "", target = numOr0(g.target), created = Number(g.created) || Date.now();
    const status = G_STATUS.indexOf(g.status) > -1 ? g.status : "active";
    const out = {
      id: String(g.id || uid()), title: String(g.title || "").trim().slice(0, 200), why: String(g.why || "").slice(0, 1000), cat: mapCat(g.cat || g.tag),
      horizon, due, measure: g.measure === "count" && target ? "count" : "tasks", target, unit: String(g.unit || "").replace(/\s+/g, " ").trim().slice(0, 24),
      current: numOr0(g.current), status, created, achievedAt: status === "achieved" ? Number(g.achievedAt) || created : 0
    };
    out.hKey = typeof g.hKey === "string" && /^\d{4}(-(W\d{2}|Q[1-4]|\d{2}))?$/.test(g.hKey) ? g.hKey : hKeyOf(horizon, due || iso(new Date(created)));
    return out;
  }
  function normProject(p) {
    return {
      id: String(p.id || uid()), name: String(p.name || p.title || "").replace(/\s+/g, " ").trim().slice(0, 80), cat: mapCat(p.cat || p.tag),
      goal: p.goal ? String(p.goal) : "", due: DATE_RE.test(p.due || "") ? p.due : "", status: P_STATUS.indexOf(p.status) > -1 ? p.status : "active",
      ms: (Array.isArray(p.ms) ? p.ms : []).filter((m) => m && typeof m === "object").map((m) => ({ id: String(m.id || uid()), t: String(m.t || "").trim().slice(0, 200), done: !!m.done })).filter((m) => m.t),
      created: Number(p.created) || Date.now()
    };
  }
  /* ---- v7 data: pins, quick-add verbs, Archive + Trash, Renewals & Payments, note images ---- */
  const VERB_KEYS = ["buy", "pay", "followup", "do", "meet", "attend", "call", "reply", "send", "read", "book"];
  const BIN_KINDS = ["task", "note", "goal", "project", "bill"];
  const BIN_DAYS = 30; // Trash empties itself after 30 days
  const BILL_CATS = ["subscription", "rent", "utility", "loan", "insurance", "card", "school", "other"];
  const BILL_CAT_LABEL = { subscription: "Subscription", rent: "Rent", utility: "Utility bill", loan: "Loan / EMI", insurance: "Insurance", card: "Card bill", school: "School fee", other: "Other" };
  const BILL_CAT_ICON = { subscription: "📺", rent: "🏠", utility: "💡", loan: "🏦", insurance: "🛡️", card: "💳", school: "🎓", other: "🧾" };
  const BILL_REC = ["monthly", "quarterly", "half", "yearly", "custom", "once"];
  const BILL_REC_LABEL = { monthly: "Monthly", quarterly: "Quarterly", half: "Every 6 months", yearly: "Yearly", custom: "Every N days", once: "One-time" };
  const BILL_MONTHS = { monthly: 1, quarterly: 3, half: 6, yearly: 12 };
  const CURRENCIES = ["BDT", "USD", "EUR", "GBP", "INR", "SAR", "AED"];
  const CUR_SYM = { BDT: "৳", USD: "$", EUR: "€", GBP: "£", INR: "₹", SAR: "SAR ", AED: "AED " };
  const IMG_ID_RE = /^img-[a-z0-9]{6,40}$/;
  function okHttps(u) { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" && /\./.test(x.hostname) && !/[\s<>"]/.test(String(u).trim()); } catch (e) { return false; } }
  function normImgs(a) {
    const seenIds = new Set();
    return (Array.isArray(a) ? a : []).filter((x) => x && IMG_ID_RE.test(String(x.id)) && !seenIds.has(String(x.id)) && seenIds.add(String(x.id))).slice(0, 24).map((x) => ({
      id: String(x.id), w: Math.max(0, Math.round(+x.w) || 0), h: Math.max(0, Math.round(+x.h) || 0), size: Math.max(0, Math.round(+x.size) || 0),
      type: /^image\/(webp|jpeg|png|gif)$/.test(x.type) ? x.type : "image/jpeg"
    }));
  }
  function normNote(n) {
    const out = { id: String(n.id || uid()), title: String(n.title || ""), label: cleanLabel(n.label), body: String(n.body || ""), color: COLORS.indexOf(n.color) > -1 ? n.color : "yellow", pinned: !!n.pinned, updated: Number(n.updated) || Date.now() };
    const im = normImgs(n.imgs); if (im.length) out.imgs = im;
    return out;
  }
  function normBill(b) {
    const due = DATE_RE.test(b.due || "") ? b.due : todayIso();
    const rec = BILL_REC.indexOf(b.rec) > -1 ? b.rec : "monthly";
    const lead0 = Math.round(+b.lead);
    const out = {
      id: String(b.id || uid()), name: String(b.name || b.title || "").replace(/\s+/g, " ").trim().slice(0, 80),
      cat: BILL_CATS.indexOf(b.cat) > -1 ? b.cat : "other", amount: numOr0(b.amount, 1e10), cur: CURRENCIES.indexOf(b.cur) > -1 ? b.cur : "BDT",
      due, rec, every: Math.min(3650, Math.max(1, Math.round(+b.every) || 30)),
      lead: b.lead === "" || b.lead == null || !isFinite(lead0) ? 3 : Math.max(0, Math.min(60, lead0)),
      method: String(b.method || "").slice(0, 500), auto: !!b.auto, url: okHttps(b.url) ? String(b.url).trim() : "",
      anchor: +b.anchor >= 1 && +b.anchor <= 31 ? Math.round(+b.anchor) : +due.slice(8),
      history: (Array.isArray(b.history) ? b.history : []).filter((h) => h && typeof h === "object" && DATE_RE.test(h.due || "")).slice(-120)
        .map((h) => ({ at: Number(h.at) || 0, due: h.due, amount: numOr0(h.amount, 1e10), cur: CURRENCIES.indexOf(h.cur) > -1 ? h.cur : "BDT" })),
      created: Number(b.created) || Date.now()
    };
    out.mod = Number(b.mod) || out.created;
    if (rec === "once" && b.paid) out.paid = true;
    if (typeof b.reminded === "string" && DATE_RE.test(b.reminded)) out.reminded = b.reminded;
    return out;
  }
  const NORM_KIND = { task: (x) => normTask(x), note: (x) => normNote(x), goal: (x) => normGoal(x), project: (x) => normProject(x), bill: (x) => normBill(x) };
  const itemTitle = (kind, x) => (kind === "project" || kind === "bill" ? x.name : kind === "note" ? x.title || String(x.body || "").split("\n")[0].slice(0, 60) || (x.imgs && x.imgs.length ? "Image note" : "") : x.title);
  // Archive / Trash entries: { kind, at (ms it was moved), item }. Items keep their own shape so a restore is exact.
  function normBin(a) {
    const out = [], keys = new Set();
    (Array.isArray(a) ? a : []).forEach((e) => {
      if (!e || typeof e !== "object" || BIN_KINDS.indexOf(e.kind) < 0 || !e.item || typeof e.item !== "object") return;
      let item; try { item = NORM_KIND[e.kind](e.item); } catch (er) { return; }
      if (!itemTitle(e.kind, item) && !(e.kind === "note" && (item.body.trim() || item.imgs))) return;
      const k = e.kind + ":" + item.id; if (keys.has(k)) return; keys.add(k);
      out.push({ kind: e.kind, at: Number(e.at) || Date.now(), item });
    });
    return out.slice(-5000);
  }
  // plans: { periodKey: {...fields} }; keys 2026-10-10 (day), 2026-W41 (week), 2026-10 (month), 2026 (year).
  const PLAN_KEY_RE = /^\d{4}(-W\d{2}|-\d{2}(-\d{2})?)?$/;
  const PLAN_TEXT = ["intention", "wins", "lessons", "grat", "focus", "well", "improve", "next", "theme"];
  function normPlan(o) {
    const out = {};
    if (!o || typeof o !== "object") return out;
    PLAN_TEXT.forEach((f) => { if (typeof o[f] === "string" && o[f].trim()) out[f] = o[f].slice(0, 4000); });
    const mood = Math.round(+o.mood); if (mood >= 1 && mood <= 5) out.mood = mood;
    if (Array.isArray(o.top)) { const a = o.top.slice(0, 3).map((x) => (x && typeof x === "object" ? Object.assign({ t: String(x.t || "").slice(0, 300) }, x.task ? { task: String(x.task) } : {}, x.done ? { done: true } : {}) : { t: "" })); if (a.some((x) => x.t.trim() || x.task)) out.top = a; }
    if (Array.isArray(o.outcomes)) { const a = o.outcomes.slice(0, 3).map((x) => (x && typeof x === "object" ? Object.assign({ t: String(x.t || "").slice(0, 300) }, x.goal ? { goal: String(x.goal) } : {}) : { t: "" })); if (a.some((x) => x.t.trim() || x.goal)) out.outcomes = a; }
    return out;
  }
  function normPlans(p) {
    const out = {};
    if (!p || typeof p !== "object" || Array.isArray(p)) return out;
    Object.keys(p).forEach((k) => { if (!PLAN_KEY_RE.test(k)) return; const v = normPlan(p[k]); if (Object.keys(v).length) out[k] = v; });
    return out;
  }

  // F12 (14.13): a new install gets a few neutral, clearly marked examples. Fixed ids ("ex-…") let "Clear examples" find them,
  // and two new devices that sync share one set instead of doubling it. Installs from before 14.13 keep what they have.
  function exampleRaw(bn) {
    const T = todayIso(), L = (e, b) => (bn ? b : e);
    return {
      tasks: [
        { id: "ex-t1", title: L("Try: tap the circle to complete this task", "চেষ্টা করুন: কাজটি শেষ করতে বৃত্তে ট্যাপ করুন"), pri: "p2", due: T, tag: "Personal", focus: true },
        { id: "ex-t2", title: L("Try: tap this task to add steps, a note or a reminder", "চেষ্টা করুন: ধাপ, নোট বা রিমাইন্ডার যোগ করতে এই কাজে ট্যাপ করুন"), pri: "p3", due: T, tag: "Personal", subs: [{ id: "ex-s1", t: L("Example step one", "উদাহরণ ধাপ ১") }, { id: "ex-s2", t: L("Example step two", "উদাহরণ ধাপ ২") }] },
        { id: "ex-t3", title: L("Example: plan something for tomorrow", "উদাহরণ: আগামীকালের জন্য কিছু পরিকল্পনা করুন"), pri: "p3", due: addDays(T, 1), tag: "Work", project: "ex-p1" },
        { id: "ex-t4", title: L("Example: a task without a date", "উদাহরণ: তারিখ ছাড়া একটি কাজ"), pri: "p4", due: "", tag: "Misc" }
      ],
      notes: [
        { id: "ex-n1", title: L("Example note", "উদাহরণ নোট"), body: L("This is an example note. Tap it to edit, or tap “Clear examples” on Today to remove every example.", "এটি একটি উদাহরণ নোট। এডিট করতে ট্যাপ করুন, বা সব উদাহরণ সরাতে আজ স্ক্রিনে “উদাহরণ মুছুন” চাপুন।"), color: "yellow", pinned: true, updated: Date.now() },
        { id: "ex-n2", title: L("Example checklist", "উদাহরণ চেকলিস্ট"), body: L("- [ ] First item\n- [x] A finished item\n- [ ] Start a line with - [ ] to make a tick box", "- [ ] প্রথম আইটেম\n- [x] শেষ হওয়া আইটেম\n- [ ] লাইনের শুরুতে - [ ] দিলে টিক বক্স হয়"), color: "mint", pinned: false, updated: Date.now() - 6e4 }
      ],
      goals: [{ id: "ex-g1", title: L("Example goal: read 12 books", "উদাহরণ লক্ষ্য: ১২টি বই পড়া"), why: L("An example goal. Edit it, or clear the examples.", "এটি একটি উদাহরণ লক্ষ্য। এডিট করুন, বা উদাহরণগুলো মুছে দিন।"), cat: "Learning", horizon: "year", due: T.slice(0, 4) + "-12-31", measure: "count", target: 12, unit: L("books", "বই"), current: 3 }],
      projects: [{ id: "ex-p1", name: L("Example project", "উদাহরণ প্রজেক্ট"), cat: "Work", due: addDays(T, 14), status: "active", ms: [{ t: L("Example milestone", "উদাহরণ মাইলস্টোন"), done: true }, { t: L("Next milestone", "পরের মাইলস্টোন") }] }],
      bills: [{ id: "ex-b1", name: L("Example payment: Internet bill", "উদাহরণ পেমেন্ট: ইন্টারনেট বিল"), cat: "utility", amount: 1000, cur: "BDT", due: addDays(T, 3), rec: "monthly", lead: 3 }]
    };
  }
  function sampleData() {
    let bn = false;
    try { bn = /^bn\b/i.test(navigator.language || ""); } catch (e) {}
    return normalise(exampleRaw(bn));
  }
  // An example is untouched while its text is as shipped (in either language). Ticking it off or moving its date is fine;
  // once you rewrite it, it is yours and "Clear examples" leaves it alone.
  const EX_COLS = ["tasks", "notes", "goals", "projects", "bills"];
  const exSig = (c, x) => c === "tasks" ? x.title + "\n" + (x.notes || "") : c === "notes" ? x.title + "\n" + x.body : c === "bills" ? x.name + "\n" + x.amount : c === "goals" ? x.title + "\n" + (x.why || "") : String(x.name || "");
  let exSigs = null;
  function isExample(c, x) {
    if (!x || typeof x.id !== "string" || x.id.slice(0, 3) !== "ex-") return false;
    if (!exSigs) { exSigs = new Set(); [false, true].forEach((bn) => { const d = normalise(exampleRaw(bn)); EX_COLS.forEach((k) => d[k].forEach((y) => exSigs.add(k + "|" + y.id + "|" + exSig(k, y)))); }); }
    return exSigs.has(c + "|" + x.id + "|" + exSig(c, x));
  }
  const exampleItems = () => { const out = []; EX_COLS.forEach((c) => (state[c] || []).forEach((x) => { if (isExample(c, x)) out.push({ c, id: x.id }); })); return out; };

  let migratedFrom = 0;
  function readStore() {
    let raw = store.get(KEY);
    if (raw == null) raw = store.get("hafijur-app"); // earlier build's key, if ever present on this origin
    if (raw == null) return null;
    const parsed = JSON.parse(raw), d = normalise(parsed);
    const v = +parsed.version || 1;
    // Older data: keep one untouched copy aside before it is rewritten in the current shape.
    if (v < DATA_VERSION) { migratedFrom = v; if (store.get(KEY + "-v" + v + "-backup") == null) store.set(KEY + "-v" + v + "-backup", raw); }
    return d;
  }
  // F12 (14.13): new install or an existing one? Decided once, before anything is written, and kept in its own key.
  // Existing = anything BirdsVee/Fikro stored before (data, settings or the sync side table).
  const INSTALL_KEY = "fikro-install";
  const installKind = (() => {
    const k = store.get(INSTALL_KEY);
    if (k === "new" || k === "existing") return k;
    const v = [KEY, "hafijur-app", SET_KEY, THEME_KEY, "fikro-sync-v1", "fikro-lock"].some((x) => store.get(x) != null) ? "existing" : "new";
    store.set(INSTALL_KEY, v);
    return v;
  })();
  let state = null, loadProblem = false, recovered = "", bootSeeded = false;
  var syncApi = null; // v14.11 cloud sync, set up further down
  try { state = readStore(); }
  catch (bad) {
    // Saved data is unreadable: keep a copy aside, never overwrite it silently.
    store.set(KEY + "-unreadable-" + Date.now(), store.get(KEY) || "");
    loadProblem = true;
    // v6: recover from the last known good copy when there is one.
    try { const lg = store.get(KEY + "-lastgood"); if (lg) { state = normalise(JSON.parse(lg)); recovered = store.get(KEY + "-lastgood-day") || "earlier"; } } catch (e2) { state = null; }
    if (!state) state = emptyState();
  }
  if (!state) { state = sampleData(); bootSeeded = true; save(); } // first run only
  else if (migratedFrom || recovered) save(); // v1–v5 → v6 schema, or restored copy

  function serialise(extra) { return Object.assign({ app: "fikro", version: DATA_VERSION }, extra, { tasks: state.tasks, notes: state.notes, tags: state.tags, log: state.log, goals: state.goals, projects: state.projects, plans: state.plans, bills: state.bills, lists: state.lists || [], archive: state.archive, trash: state.trash }); }
  // v6: writes are debounced (one localStorage write per 300 ms burst) and flushed on hide / pagehide / unload.
  function save() {
    dataRev++;
    if (saveT) return;
    saveT = setTimeout(flushSave, 300);
  }
  function flushSave() {
    if (saveT) { clearTimeout(saveT); saveT = 0; }
    const raw = JSON.stringify(serialise({ saved: new Date().toISOString() }));
    const ok = store.set(KEY, raw);
    if (!ok && persistent && !saveWarned) { saveWarned = true; toast("Couldn't save on this device. Export a backup."); }
    if (ok) { saveWarned = false; keepLastGood(raw); if (syncApi) syncApi.onSaved(); }
    return ok;
  }
  // Last known good copy (at most one write per day): the recovery path when the main copy is ever corrupted.
  function keepLastGood(raw) {
    const T = todayIso();
    try { if (store.get(KEY + "-lastgood-day") === T) return; store.set(KEY + "-lastgood", raw); store.set(KEY + "-lastgood-day", T); } catch (e) {}
  }
  try { if (persistent && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

  /* ================= Settings ================= */
  const settings = Object.assign({ start: "today", weekStart: 6, lastTab: "today", lastExport: 0, since: Date.now(), snooze: 0, tipSeen: false, bannerHidden: false, quote: 0, planSeg: "planner", planView: "day",
    pushEndpoint: "" /* reserved for future Cloudflare Worker web push; unused */,
    layout: "compact", tasksView: "list", autoParent: false, prayer: true, asr: "hanafi", installHidden: 0, links: null, sync: { endpoint: "", enabled: false },
    taskSub: "today", pinChips: [], hijriAdj: -1 /* v7 */ }, APPEAR_DEFAULTS, (() => { try { return JSON.parse(store.get(SET_KEY) || "{}") || {}; } catch (e) { return {}; } })());
  if ([0, 1, 6].indexOf(+settings.weekStart) < 0) settings.weekStart = 6;
  settings.weekStart = +settings.weekStart;
  // F12: an install from before 14.13 whose settings have no name field (or no settings at all) greeted "Hafijur" by
  // default. Keep that greeting by writing it once; a name that was saved (even an empty one) is left as it is.
  let legacyNameSet = false;
  if (installKind === "existing") {
    let raw = null; try { raw = JSON.parse(store.get(SET_KEY) || "null"); } catch (e) { raw = null; }
    if (!raw || typeof raw !== "object" || typeof raw.name !== "string") { settings.name = LEGACY_NAME; legacyNameSet = true; }
  }
  normAppearance(settings);
  if (["planner", "goals", "projects"].indexOf(settings.planSeg) < 0) settings.planSeg = "planner";
  if (["day", "week", "month", "year"].indexOf(settings.planView) < 0) settings.planView = "day";
  if (typeof settings.pushEndpoint !== "string") settings.pushEndpoint = "";
  if (settings.layout !== "detailed") settings.layout = "compact";
  if (["list", "priority", "matrix"].indexOf(settings.tasksView) < 0) settings.tasksView = "list";
  settings.autoParent = settings.autoParent === true; settings.prayer = settings.prayer !== false;
  if (settings.asr !== "shafi") settings.asr = "hanafi";
  // v7: Tasks section remembers its sub-view (Today, Upcoming, All, Plan); older "last tab" values are kept as they are.
  if (["today", "upcoming", "tasks", "plan"].indexOf(settings.taskSub) < 0) settings.taskSub = ["today", "tasks", "plan"].indexOf(settings.lastTab) > -1 ? settings.lastTab : "today";
  if (!Array.isArray(settings.pinChips)) settings.pinChips = [];
  { const a = Math.round(+settings.hijriAdj); settings.hijriAdj = isFinite(a) && settings.hijriAdj !== null && settings.hijriAdj !== "" ? Math.max(-2, Math.min(2, a)) : -1; }
  function saveSettings() { store.set(SET_KEY, JSON.stringify(settings)); if (syncApi) syncApi.onSaved(); }
  if (store.get(SET_KEY) == null || legacyNameSet) saveSettings();

  /* ================= Smart input parser ================= */
  const WD3 = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const WD_FULL = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const WD_PAT = "(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)";
  const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MON_PAT = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
  function nextWd(T, idx, allowToday) { let diff = (idx - fromIso(T).getDay() + 7) % 7; if (diff === 0 && !allowToday) diff = 7; return addDays(T, diff); }
  function catFromToken(w) {
    w = w.toLowerCase();
    for (const c of CATS) if (c.toLowerCase() === w) return c;
    if (CAT_ALIAS[w]) return CAT_ALIAS[w];
    if (w.length >= 2) { const m = CATS.filter((c) => c.toLowerCase().indexOf(w) === 0); if (m.length === 1) return m[0]; }
    return "";
  }
  function to24(h, m, ap) {
    h = +h; m = +(m || 0);
    if (m > 59) return "";
    if (ap) { if (h < 1 || h > 12) return ""; ap = ap.toLowerCase(); if (ap === "pm" && h < 12) h += 12; if (ap === "am" && h === 12) h = 0; }
    else if (h > 23) return "";
    return pad(h) + ":" + pad(m);
  }
  /**
   * Parse a quick-capture line. Returns {title, due, time, tag, pri, rec, focus, chips}.
   * Unset fields are "" (or false). Recognised tokens are removed from the title.
   */
  // v8: Banglish + Bangla weekday names (Sunday = 0).
  const BN_WD = [["robibar", "robbar", "rabibar", "রবিবার", "রোববার"], ["shombar", "sombar", "somvar", "shombaar", "সোমবার"], ["mongolbar", "mongalbar", "মঙ্গলবার"],
    ["budhbar", "budhobar", "budbar", "বুধবার"], ["brihoshpotibar", "brihospotibar", "bishudbar", "bishshudbar", "বৃহস্পতিবার"], ["shukrobar", "sukrobar", "shukkurbar", "শুক্রবার"], ["shonibar", "sonibar", "shanibar", "শনিবার"]];
  const BN_WD_PAT = "(" + BN_WD.flat().join("|") + ")";
  const bnWd = (w) => { w = String(w).toLowerCase(); return BN_WD.findIndex((a) => a.indexOf(w) > -1); };
  function parseQuick0(text, now) {
    now = now || clock();
    const T = iso(now);
    const r = { title: "", due: "", time: "", tag: "", pri: "", rec: "", focus: false, project: "", chips: [] };
    // v8: Bangla digits → ASCII so "২০ তারিখ" and "৫টা" parse like "20" and "5".
    let s = " " + String(text || "").replace(/[\u09e6-\u09ef]/g, (c) => String(c.charCodeAt(0) - 0x09e6)).replace(/\s+/g, " ") + " ";
    // Try a regex once; fn returns false to leave the text untouched.
    const take = (re, fn) => {
      const m = s.match(re); if (!m) return false;
      if (fn(m) === false) return false;
      s = s.slice(0, m.index) + " " + s.slice(m.index + m[0].length);
      return true;
    };
    // Category: #work, #fin, #biz…
    take(/\s#([a-z]+)(?=\s)/i, (m) => { const c = catFromToken(m[1]); if (!c) return false; r.tag = c; });
    // Project: +OfficeMove / +office-move / +off (unique prefix). Unknown names stay in the title.
    take(/\s\+([a-z\u0980-\u09ff][\w\u0980-\u09ff-]*)(?=\s)/i, (m) => { const p = projectFromToken(m[1]); if (!p) return false; r.project = p.id; });
    // Priority (v6): !1..!4 or p1..p4 (as their own word), ! = P2 High, !! = P1 Urgent, !!! = P1 + Top 3 focus,
    // !urgent / !high / !normal / !low, and the words "urgent" / "asap" (P1).
    take(/\s!([1-4])(?=\s)/, (m) => { r.pri = "p" + m[1]; }) ||
      take(/\s!(urgent|high|med|medium|normal|low)(?=\s)/i, (m) => { r.pri = normPri(m[1]); }) ||
      take(/\s(!{1,3})(?=\s)/, (m) => { r.pri = m[1].length === 1 ? "p2" : "p1"; if (m[1].length === 3) r.focus = true; }) ||
      take(/\s[pP]([1-4])(?=\s*$)/, (m) => { r.pri = "p" + m[1]; }) ||
      take(/\s(?:urgent(?:ly)?|asap)(?=\s)/i, () => { r.pri = "p1"; }) ||
      take(/\s(high|low)\s+priority(?=\s)/i, (m) => { r.pri = m[1].toLowerCase() === "high" ? "p2" : "p4"; });
    // Recurrence
    take(new RegExp("\\severy\\s+" + WD_PAT + "(?=\\s)", "i"), (m) => { r.rec = "weekly"; r.recWd = WD3.indexOf(m[1].slice(0, 3).toLowerCase()); r.due = nextWd(T, r.recWd, true); }) ||
      take(/\s(?:every\s?day|daily)(?=\s)/i, () => { r.rec = "daily"; }) ||
      take(/\s(?:every\s+week|weekly)(?=\s)/i, () => { r.rec = "weekly"; }) ||
      take(/\s(?:every\s+month|monthly)(?=\s)/i, () => { r.rec = "monthly"; });
    // Dates
    const setDue = (d) => { if (r.due || !d) return false; r.due = d; };
    take(/\s(?:on\s+|by\s+)?(\d{4})-(\d{2})-(\d{2})(?=\s)/, (m) => setDue(validDate(+m[1], +m[2], +m[3])));
    take(/\s(?:on\s+|by\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (m) => { // DD/MM(/YY)
      let y = m[3] ? +m[3] : now.getFullYear(); if (y < 100) y += 2000;
      let d = validDate(y, +m[2], +m[1]); if (d && !m[3] && d < T) d = validDate(y + 1, +m[2], +m[1]);
      return setDue(d);
    });
    const monthDay = (dd, mon, yy) => {
      const mi = MON.indexOf(mon.slice(0, 3).toLowerCase()) + 1; let y = yy ? +yy : now.getFullYear();
      let d = validDate(y, mi, +dd); if (d && !yy && d < T) d = validDate(y + 1, mi, +dd);
      return setDue(d);
    };
    take(new RegExp("\\s(?:on\\s+|by\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+" + MON_PAT + "(?:,?\\s+(\\d{4}))?(?=\\s)", "i"), (m) => monthDay(m[1], m[2], m[3])) ||
      take(new RegExp("\\s(?:on\\s+|by\\s+)?" + MON_PAT + "\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?(?=\\s)", "i"), (m) => monthDay(m[2], m[1], m[3]));
    take(/\s(?:on\s+|by\s+)?(?:day after tomorrow|overmorrow)(?=\s)/i, () => setDue(addDays(T, 2)));
    // v8 Banglish + Bangla: aj/aaj (today), kal/kalke (tomorrow: tasks look ahead), porshu (day after), "15 tarikh",
    // "agami shukrobar" / bare Bangla weekdays (next one after today), shokal/dupur/bikel/shondha/raat + "5ta".
    take(/\s(?:porshu|porshu|porsu|poshu|porshudin|পরশু|পরশুদিন)(?=\s)/i, () => setDue(addDays(T, 2)));
    take(/\s(?:kal|kaal|kalke|kaalke|কাল|কালকে|আগামীকাল)(?=\s)/i, () => setDue(addDays(T, 1)));
    take(/\s(?:aj|aaj|ajke|aajke|আজ|আজকে)(?=\s)/i, () => setDue(T));
    take(/\s(\d{1,2})\s?(?:tarikh|tarikhe|tarik|তারিখ|তারিখে)(?=\s)/i, (m) => {
      const n = +m[1]; if (n < 1 || n > 31) return false;
      const d0 = fromIso(T);
      for (let k = 0; k < 13; k++) { const y = d0.getFullYear(), mo = d0.getMonth() + 1 + k; const d = validDate(y + Math.floor((mo - 1) / 12), ((mo - 1) % 12) + 1, n); if (d && d >= T) return setDue(d); }
      return false;
    });
    take(new RegExp("\\s(?:(agami|agamee|shamner|samner|ei|next|this|আগামী|সামনের|এই)\\s+)?" + BN_WD_PAT + "(?=\\s)", "i"), (m) => {
      const w = bnWd(m[2]); if (w < 0) return false;
      return setDue(nextWd(T, w, /^(ei|this|এই)$/i.test(m[1] || "")));
    });
    take(/\s(?:on\s+|by\s+)?(?:tomorrow|tmrw?|tmw)(?=\s)/i, () => setDue(addDays(T, 1)));
    take(/\s(?:by\s+|for\s+)?today(?=\s)/i, () => setDue(T));
    take(/\s(?:by\s+|for\s+)?tonight(?=\s)/i, () => { setDue(T); if (!r.time) r.time = "20:00"; });
    take(/\snext\s+week(?=\s)/i, () => setDue(nextWd(T, settings.weekStart, false)));
    take(/\snext\s+month(?=\s)/i, () => { const d = fromIso(T); return setDue(iso(new Date(d.getFullYear(), d.getMonth() + 1, 1))); });
    take(/\sin\s+(\d{1,3})\s+(days?|weeks?)(?=\s)/i, (m) => setDue(addDays(T, +m[1] * (/^w/i.test(m[2]) ? 7 : 1))));
    // Times
    const setTime = (v) => { if (r.time || !v) return false; r.time = v; };
    take(/\s(?:at\s+|@)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)(?=\s)/i, (m) => setTime(to24(m[1], m[2], m[3]))) ||
      take(/\s(?:at\s+|@)?([01]?\d|2[0-3])[:.]([0-5]\d)(?=\s)/, (m) => setTime(to24(m[1], m[2]))) ||
      take(/\s(?:at\s+)?noon(?=\s)/i, () => setTime("12:00")) ||
      take(/\s(?:at|@)\s*(\d{1,2})(?=\s)/i, (m) => { const h = +m[1]; if (h > 23) return false; return setTime(pad(h >= 1 && h <= 6 ? h + 12 : h) + ":00"); });
    // v8: "shokal 9ta", "bikel 5ta", "raat 10 tay", "সন্ধ্যা ৭টা", "5ta" (1–6 = pm, like "at 5").
    take(/\s(shokal|sokal|sakal|dupur|bikel|bikal|bikele|bikale|shondha|sondha|sondhya|sandhya|raat|rat|rate|raate|সকাল|সকালে|দুপুর|দুপুরে|বিকাল|বিকেল|বিকালে|বিকেলে|সন্ধ্যা|সন্ধ্যায়|রাত|রাতে)\s+(\d{1,2})(?:[:.](\d{2}))?\s?(?:ta|tay|tai|te|টা|টায়|টার)?(?=\s)/i, (m) => {
      let h = +m[2], mm = m[3] || "00"; if (h > 12 || +mm > 59) return false;
      const per = m[1].toLowerCase();
      if (/^(dupur|দুপুর)/.test(per)) { if (h < 6) h += 12; }
      else if (/^(bik|shon|son|san|বিক|সন্ধ)/.test(per)) { if (h < 12) h += 12; }
      else if (/^(raa?t|রাত)/.test(per)) { if (h >= 5 && h < 12) h += 12; else if (h === 12) h = 0; }
      else if (h === 12) h = 0; // shokal 12 is unusual; treat as midnight-ish rather than noon
      return setTime(pad(h) + ":" + mm);
    }) ||
      take(/\s(\d{1,2})(?:[:.](\d{2}))?\s?(?:tay|tai|টায়|baje|বাজে)(?=\s)/i, (m) => { const h = +m[1]; if (h > 23 || +(m[2] || 0) > 59) return false; return setTime(pad(h >= 1 && h <= 6 ? h + 12 : h) + ":" + (m[2] || "00")); });
    // Weekdays (after times: a bare short name counts only as the last word left, so "sun cream" stays a title)
    take(new RegExp("\\s(?:(on|next|this|by)\\s+)?" + WD_PAT + "(?=\\s)", "i"), (m) => {
      const w = m[2].toLowerCase();
      // A bare short name ("fri", "sat") counts only as the last word, so "sun cream" stays a title.
      if (!m[1] && WD_FULL.indexOf(w) < 0 && s.slice(m.index + m[0].length).trim()) return false;
      return setDue(nextWd(T, WD3.indexOf(w.slice(0, 3)), (m[1] || "").toLowerCase() === "this"));
    });
    // Defaults: a time with no date = today, or tomorrow if that time has passed; repeats start today.
    if (r.time && !r.due) r.due = new Date(T + "T" + r.time) > now ? T : addDays(T, 1);
    if (r.rec && !r.due) r.due = T;
    // Title: what's left, minus dangling joiners.
    let title = s.replace(/\s+/g, " ").trim();
    for (let i = 0; i < 3; i++) title = title.replace(/\s+(on|at|by|due|for)$/i, "").replace(/^(on|at|by)\s+/i, "");
    r.title = title;
    if (r.due) r.chips.push({ k: "due", label: "📅 " + fmtDue(r.due, T) });
    if (r.time) r.chips.push({ k: "time", label: "⏰ " + fmtTime(r.time) });
    if (r.tag) r.chips.push({ k: "tag", label: r.tag, cls: "x-cat " + catCls(r.tag) });
    if (r.pri) r.chips.push({ k: "pri", label: "⚑ " + r.pri.toUpperCase() + " " + PRI_LABEL[r.pri], cls: "x-pc--" + r.pri });
    if (r.focus) r.chips.push({ k: "focus", label: "⭐ Top 3" });
    if (r.rec) r.chips.push({ k: "rec", label: "🔁 " + r.rec[0].toUpperCase() + r.rec.slice(1) });
    if (r.project) r.chips.push({ k: "project", label: "📁 " + findProject(r.project).name });
    return r;
  }
  const projNorm = (s) => String(s).toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/g, "");
  function projectFromToken(w) {
    const k = projNorm(w); if (!k) return null;
    const list = state.projects.slice().sort((a, b) => (a.status === "done") - (b.status === "done"));
    const exact = list.find((p) => projNorm(p.name) === k); if (exact) return exact;
    if (k.length < 2) return null;
    const pre = list.filter((p) => p.status !== "done" && projNorm(p.name).indexOf(k) === 0);
    return pre.length === 1 ? pre[0] : null;
  }
  function chipsHTML(chips) { return chips.map((c) => '<span class="x-pc ' + (c.cls || "") + '">' + esc(c.label) + "</span>").join(""); }

  /* ================= Formatting ================= */
  function fmtDue(d, T) {
    if (!d) return "";
    T = T || todayIso();
    if (d === T) return "Today";
    if (d === addDays(T, 1)) return "Tomorrow";
    if (d === addDays(T, -1)) return "Yesterday";
    const x = fromIso(d), diff = Math.round((x - fromIso(T)) / DAY);
    if (diff > 1 && diff < 7) return x.toLocaleDateString(DLOC(), { weekday: "long" });
    return x.toLocaleDateString(DLOC(), { day: "numeric", month: "short", year: x.getFullYear() === fromIso(T).getFullYear() ? undefined : "numeric" });
  }
  function dueWord(d, T) { const s = fmtDue(d, T); return /^(Today|Tomorrow|Yesterday)$/.test(s) ? s.toLowerCase() : s; }
  function fmtTime(hm) { const h = +hm.slice(0, 2); return (h % 12 || 12) + ":" + hm.slice(3) + " " + (h < 12 ? "am" : "pm"); }
  function fmtWhen(t, T) { return fmtDue(t.due, T) + (t.time ? ", " + fmtTime(t.time) : ""); }
  function dueTs(t) { return t.due && t.time ? new Date(t.due + "T" + t.time).getTime() : NaN; }
  function isLate(t, T) {
    if (!t.due || t.done) return false;
    if (t.due < T) return true;
    return t.due === T && !!t.time && dueTs(t) <= nowMs();
  }

  /* ================= Task logic ================= */
  const findTask = (id) => state.tasks.find((x) => x.id === id);
  const findGoal = (id) => (id ? state.goals.find((x) => x.id === id) : null);
  const findProject = (id) => (id ? state.projects.find((x) => x.id === id) : null);
  const openFocus = () => state.tasks.filter((t) => t.focus && !t.done);
  function groupOf(t, T) {
    if (t.done) return "done";
    if (!t.due) return "nodate";
    if (t.due < T) return "overdue";
    if (t.due === T) return "today";
    if (t.due === addDays(T, 1)) return "tomorrow";
    return "later";
  }
  const GROUPS = [["overdue", "Overdue"], ["today", "Today"], ["tomorrow", "Tomorrow"], ["later", "Later"], ["nodate", "No date"]];
  const DRAGGABLE = { today: 1, tomorrow: 1, nodate: 1 };
  function sortGroup(g, list) {
    if (g === "done") return list.sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    if (g === "overdue" || g === "later") return list.sort((a, b) => (a.due + (a.time || "99")).localeCompare(b.due + (b.time || "99")) || a.order - b.order);
    return list.sort((a, b) => a.order - b.order);
  }
  function grouped(list, T) {
    const out = { overdue: [], today: [], tomorrow: [], later: [], nodate: [], done: [] };
    list.forEach((t) => out[groupOf(t, T)].push(t));
    Object.keys(out).forEach((g) => sortGroup(g, out[g]));
    return out;
  }
  const nextOrder = () => state.tasks.reduce((m, t) => Math.max(m, t.order), -1) + 1;
  // Move a task to sit before `beforeId` (or at the end) within its group, reusing the group's order slots.
  function reorder(id, beforeId) {
    const t = findTask(id); if (!t) return false;
    const T = todayIso(), g = groupOf(t, T);
    const list = sortGroup(g, state.tasks.filter((x) => groupOf(x, T) === g));
    const slots = list.map((x) => x.order).sort((a, b) => a - b);
    const rest = list.filter((x) => x !== t);
    let at = beforeId ? rest.findIndex((x) => x.id === beforeId) : rest.length;
    if (at < 0) at = rest.length;
    rest.splice(at, 0, t);
    rest.forEach((x, i) => { x.order = slots[i]; });
    save();
    return true;
  }
  function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); }
  // The next due date of a repeating task, strictly after today.
  // Early completion moves to the next slot after the current due date; late completion skips missed slots.
  // Monthly keeps its anchor day (31st -> 28/29 Feb -> 31 Mar); weekly keeps its chosen weekday (recWd).
  function nextDue(t, T) {
    T = T || todayIso();
    let n = t.due || T;
    const anchor = t.recDay || +n.slice(8);
    const step = (x) => {
      if (t.rec === "daily") return addDays(x, 1);
      if (t.rec === "weekly") return addDays(x, 7);
      const d = fromIso(x), y = d.getFullYear(), m = d.getMonth() + 1; return iso(new Date(y, m, Math.min(anchor, daysInMonth(y, m))));
    };
    if (t.rec === "weekly" && t.recWd != null && fromIso(n).getDay() !== t.recWd) n = nextWd(n, t.recWd, false);
    else n = step(n);
    let guard = 0;
    while (n <= T && ++guard < 5000) n = step(n);
    return n;
  }
  // Completion log: {date: {category: count}} — survives deleting/clearing tasks (streaks + weekly stats).
  function logAdd(day, cat, n) {
    const o = state.log[day] || (state.log[day] = {});
    o[cat] = Math.max(0, (o[cat] || 0) + n);
    if (!o[cat]) delete o[cat];
    if (!Object.keys(o).length) delete state.log[day];
  }
  const dayTotal = (d) => { const o = state.log[d]; return o ? Object.keys(o).reduce((s, k) => s + o[k], 0) : 0; };
  function streak(T) {
    T = T || todayIso();
    let d = dayTotal(T) ? T : addDays(T, -1), n = 0;
    while (dayTotal(d) > 0 && n < 10000) { n++; d = addDays(d, -1); }
    return n;
  }
  function setDone(t, done) {
    if (!!t.done === !!done) return null;
    let spawned = null;
    if (done) {
      t.done = true; t.doneAt = nowMs(); t.mod = t.doneAt; delete t.inbox;
      logAdd(iso(new Date(t.doneAt)), t.tag, 1);
      if (t.rec) {
        if (!t.series) t.series = t.id;
        spawned = normTask(Object.assign({}, t, {
          id: uid(), done: false, doneAt: 0, focus: false, due: nextDue(t), created: nowMs(), reminded: undefined, spawned: undefined,
          subs: t.subs.map((s) => ({ t: s.t, done: false })), recDay: t.rec === "monthly" ? t.recDay || +(t.due || todayIso()).slice(8) : undefined, series: t.series
        }));
        spawned.order = t.order;
        primeReminder(spawned);
        state.tasks.push(spawned);
        t.spawned = spawned.id;
      }
    } else {
      if (t.doneAt) logAdd(iso(new Date(t.doneAt)), t.tag, -1);
      t.done = false; t.doneAt = 0; t.mod = nowMs();
      if (t.spawned) { const s = findTask(t.spawned); if (s && !s.done) state.tasks.splice(state.tasks.indexOf(s), 1); }
      delete t.spawned;
      // v7: if the series still has another open instance (a later one was completed too), this one comes back as a
      // one-off, so a series never has two open repeating instances.
      if (t.rec && t.series && state.tasks.some((x) => x !== t && !x.done && x.series === t.series)) { t.rec = ""; delete t.recDay; delete t.recWd; }
    }
    save();
    return spawned;
  }
  function addTaskFrom(p, defaults) {
    const nt = normTask({
      id: uid(), title: p.title, pri: p.pri || "p3", due: p.due || "", time: p.time || "", tag: p.tag || DEFAULT_CAT,
      rec: p.rec || "", recWd: p.recWd, subs: Array.isArray(p.subs) ? p.subs : [], created: nowMs(), focus: false, project: p.project || "", goal: p.goal || "", verb: p.verb || verbOf(p.title)
    });
    // v6 Inbox: a capture with no date, category, project or goal waits in the Inbox for triage.
    if (!nt.due && !p.tag && !p.project && !p.goal && !(defaults && defaults.due) && !(defaults && defaults.noInbox)) nt.inbox = true;
    if (defaults && defaults.due && !nt.due) nt.due = defaults.due;
    if (nt.rec === "monthly") nt.recDay = +(nt.due || todayIso()).slice(8);
    if (nt.inbox && nt.due) delete nt.inbox;
    nt.order = nextOrder();
    let focusFull = false;
    if (p.focus) { if (openFocus().length < 3) nt.focus = true; else focusFull = true; }
    primeReminder(nt);
    state.tasks.push(nt); save();
    return { task: nt, focusFull };
  }
  function toggleFocus(t) {
    if (!t.focus && openFocus().length >= 3) { toast("Top 3 is full. Finish or unstar one first."); vibrate(30); return false; }
    t.focus = !t.focus; save(); if (t.focus) vibrate(10);
    return true;
  }

  /* ================= Toast ================= */
  function toast(msg, actLabel, actFn, ms) {
    const t = $("toast"), b = $("toastAct");
    $("toastMsg").textContent = msg;
    toastAction = actFn || null;
    b.hidden = !actFn; b.textContent = actLabel || "";
    t.classList.toggle("has-act", !!actFn);
    t.classList.add("is-on");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { t.classList.remove("is-on", "has-act"); toastAction = null; }, ms || (actFn ? 5000 : 1800));
  }
  // v8: uncaught errors and rejections are kept (last 20, this device only) and acknowledged once per session.
  const ERR_KEY = "fikro-errors";
  let errToasted = false;
  function errLog() { try { const a = JSON.parse(localStorage.getItem(ERR_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function logError(kind, msg, where) {
    try {
      const a = errLog(); a.push({ at: new Date().toISOString(), v: 8, kind, msg: String(msg || "").slice(0, 300), where: String(where || "").slice(0, 200) });
      localStorage.setItem(ERR_KEY, JSON.stringify(a.slice(-20)));
    } catch (e) {}
    if (!errToasted) { errToasted = true; try { toast("Something went wrong. Your data is safe.", null, null, 3500); } catch (e) {} }
    try { paintErrRow(); } catch (e) {}
  }
  window.__fikroErr = true;
  window.addEventListener("error", (e) => { if (e && e.message) logError("error", e.message, (e.filename || "").split("/").pop() + ":" + (e.lineno || 0)); });
  window.addEventListener("unhandledrejection", (e) => { const r = e && e.reason; logError("promise", (r && (r.message || r.name)) || String(r), r && r.stack ? String(r.stack).split("\n")[1] : ""); });
  function paintErrRow() {
    const b = document.getElementById("sErrCopy"); if (!b) return;
    const n = errLog().length; b.hidden = !n; b.textContent = "Copy error log (" + n + ")";
  }
  $("toastAct").onclick = () => {
    const fn = toastAction; toastAction = null;
    $("toast").classList.remove("is-on", "has-act"); clearTimeout(toast.t);
    if (fn) fn();
  };

  /* ================= Celebration ================= */
  function confetti(n) {
    if (reducedMotion()) return;
    const fx = $("fx"), cols = ["#e8506e", "#3b7bf0", "#1f9d61", "#f5a623", "#8a5cf0", "#1395a8"];
    let html = "";
    for (let i = 0; i < (n || 46); i++) {
      const a = Math.random() * Math.PI * 2, dist = 120 + Math.random() * 220;
      html += '<i style="background:' + cols[i % cols.length] + ";--x:" + Math.round(Math.cos(a) * dist) + "px;--y:" + Math.round(Math.sin(a) * dist + 160) + "px;--r:" + Math.round(Math.random() * 720 - 360) + "deg;animation-delay:" + Math.round(Math.random() * 120) + 'ms"></i>';
    }
    fx.innerHTML = html;
    clearTimeout(confetti.t); confetti.t = setTimeout(() => { fx.innerHTML = ""; }, 1600);
  }
  const openToday = (T) => state.tasks.filter((t) => !t.done && t.due && t.due <= T);

  /* ================= Theme ================= */
  const root = document.documentElement;
  function syncThemeMeta() {
    try {
      if (root.classList.contains("has-scene") && bgState.shown) { $("themeMeta").setAttribute("content", SCENE_TONE[bgState.shown]); return; }
      const c = getComputedStyle(document.body).backgroundColor; if (c) $("themeMeta").setAttribute("content", c);
    } catch (e) {}
  }
  function currentTheme() { const t = store.get(THEME_KEY); return t === "light" || t === "dark" ? t : "system"; }
  function applyTheme(v) {
    if (v === "light" || v === "dark") { root.setAttribute("data-theme", v); store.set(THEME_KEY, v); }
    else { root.removeAttribute("data-theme"); store.del(THEME_KEY); }
    syncThemeMeta();
    $$("#sTheme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v));
  }
  { const m = mq("(prefers-color-scheme: dark)"); if (m) { const f = () => { if (!root.getAttribute("data-theme")) syncThemeMeta(); }; if (m.addEventListener) m.addEventListener("change", f); else if (m.addListener) m.addListener(f); } }

  /* ================= Appearance: background scene, accent, text size ================= */
  const bgUrl = (n) => BG_URL.replace("{n}", n);
  const bgState = { shown: "", active: 0, pending: "", ready: new Set(), preloaded: new Set(), period: "" };
  function sceneWanted() { return settings.bg === "off" ? "" : SCENES.indexOf(settings.bg) > -1 ? settings.bg : periodOf(clock()); }
  function bgVisible() { return !!sceneWanted() && (tab === "today" || settings.bgAll); }
  // Wait for an image (cache or network) before fading to it; give up waiting after 1.5 s.
  function whenLoaded(url, cb) {
    let fired = false; const fin = () => { if (!fired) { fired = true; cb(); } };
    try { const im = new Image(); im.decoding = "async"; im.onload = fin; im.onerror = fin; im.src = url; if (im.complete && im.naturalWidth) fin(); } catch (e) { fin(); }
    setTimeout(fin, 1500);
  }
  function setScene(scene, instant) {
    if (scene === bgState.pending || (scene === bgState.shown && !bgState.pending)) return;
    bgState.pending = scene;
    const show = () => {
      if (bgState.pending !== scene) return;
      bgState.pending = "";
      // Every scenic surface has two layers; all of them crossfade together (same image, so one download).
      const groups = [$$("#bgfx .x-bgfx__img")].concat($$(".x-scenic").map((s) => $$(":scope > .x-scenic__img", s)));
      const prevs = [];
      groups.forEach((layers) => {
        const next = layers[1 - bgState.active], prev = layers[bgState.active];
        next.style.backgroundImage = 'url("' + bgUrl(scene) + '")';
        next.classList.add("is-on"); prev.classList.remove("is-on"); prevs.push(prev);
      });
      bgState.active = 1 - bgState.active; bgState.shown = scene; bgState.ready.add(scene);
      root.setAttribute("data-scene", scene); syncThemeMeta();
      clearTimeout(setScene.t); setScene.t = setTimeout(() => { prevs.forEach((prev) => { if (!prev.classList.contains("is-on")) prev.style.backgroundImage = ""; }); }, 1400); // free the old image after the fade
      preloadNext();
    };
    if (instant || bgState.ready.has(scene)) show(); else whenLoaded(bgUrl(scene), show);
  }
  // In Auto mode, warm the cache with the next period's scene when the browser is idle.
  function preloadNext() {
    if (settings.bg !== "auto" || !bgState.shown) return;
    const nxt = SCENES[(SCENES.indexOf(periodOf(clock())) + 1) % SCENES.length];
    if (bgState.preloaded.has(nxt) || bgState.ready.has(nxt)) return;
    bgState.preloaded.add(nxt);
    const run = () => { try { const im = new Image(); im.decoding = "async"; im.src = bgUrl(nxt); } catch (e) {} };
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 8000 }); else setTimeout(run, 3000);
  }
  // v5: the crisp scene sits in the Today banner and the slim tab headers whenever the background isn't Off;
  // the blurred full-screen layer (has-bg) still follows "Today only / all tabs".
  function applyBg(instant) {
    const scene = sceneWanted(), vis = bgVisible();
    root.classList.toggle("has-bg", vis);
    root.classList.toggle("has-scene", !!scene);
    root.style.setProperty("--bg-dim", String(Math.round(settings.bgDim * 0.5) / 100)); // 0 … 0.5 extra shade
    root.style.setProperty("--bg-blur", Math.round(settings.bgDim / 10) + "px"); // 0 … 10 px
    if (scene && tab) setScene(scene, instant || !bgState.shown);
    syncThemeMeta();
  }
  function applyAccent() { if (settings.accent === "green") root.removeAttribute("data-accent"); else root.setAttribute("data-accent", settings.accent); }
  function applyTextSize() { if (settings.textSize === "m") root.removeAttribute("data-text"); else root.setAttribute("data-text", settings.textSize); }
  function applyAppearance(instant) { applyAccent(); applyTextSize(); applyBg(instant); }
  function renderGreeting() {
    const now = clock(), T = iso(new Date());
    const doneToday = state.tasks.filter((t) => t.done && t.doneAt && iso(new Date(t.doneAt)) === T).length;
    const dn = Math.max(doneToday, dayTotal(T)), total = dn + openToday(T).length;
    const g = greetingFor(now, { name: settings.name, salam: settings.salam, done: dn, total });
    $("greet").textContent = g.title; $("greetSub").textContent = g.sub;
    bgState.period = g.period;
  }
  /* F12 (14.13): first run. A new install is asked (once, optional) what to call you, and Today offers "Clear examples"
     while untouched example items are left. Existing installs never see the name card. */
  const nameAskDue = () => installKind === "new" && !settings.name && !settings.nameAsked;
  function renderFirstRun() {
    const nc = $("nameCard"), ec = $("exCard");
    if (nc) nc.hidden = !nameAskDue();
    if (ec) ec.hidden = !exampleItems().length;
    const sb = $("sExClear"); if (sb) sb.disabled = !exampleItems().length;
  }
  function clearExamples() {
    const gone = exampleItems(); if (!gone.length) return 0;
    const ids = new Set(gone.map((x) => x.c + "|" + x.id));
    EX_COLS.forEach((c) => { state[c] = (state[c] || []).filter((x) => !ids.has(c + "|" + x.id)); });
    const pids = new Set(state.projects.map((p) => p.id)), gids = new Set(state.goals.map((g) => g.id));
    state.tasks.forEach((t) => { if (t.project && t.project.slice(0, 3) === "ex-" && !pids.has(t.project)) t.project = ""; if (t.goal && t.goal.slice(0, 3) === "ex-" && !gids.has(t.goal)) t.goal = ""; });
    state.projects.forEach((p) => { if (p.goal && p.goal.slice(0, 3) === "ex-" && !gids.has(p.goal)) p.goal = ""; });
    save(); flushSave(); renderAll(); renderFirstRun();
    toast(settings.lang === "bn" ? "উদাহরণগুলো মুছে ফেলা হয়েছে" : "Examples cleared");
    return gone.length;
  }
  function saveAskedName(v) {
    settings.nameAsked = true;
    if (v != null) settings.name = cleanName(v);
    saveSettings(); renderGreeting(); renderFirstRun();
    if (overlays.indexOf($("settings")) > -1) paintAppearance();
  }
  $("nameCard").addEventListener("submit", (e) => { e.preventDefault(); const v = cleanName($("nameIn").value); saveAskedName(v || null); });
  $("nameSkip").onclick = () => saveAskedName(null);
  $("exClear").onclick = () => clearExamples();
  // Called every minute and on resume: crossfade when the period changes.
  function bgTick() {
    const p = periodOf(clock());
    if (p !== bgState.period) renderGreeting();
    applyBg(false);
  }

  /* ================= v8 Keyboard ================= */
  // Android Chrome resizes the page for the keyboard (meta interactive-widget); iOS and older WebViews only shrink the
  // visual viewport. Either way: hide the bottom nav + FAB while typing, cap sheets at the visible height, keep the field in view.
  (function () {
    const vv = window.visualViewport; if (!vv) return;
    let tall = 0, wide = 0;
    function kb() {
      if (Math.abs(vv.width - wide) > 40) { wide = vv.width; tall = 0; } // rotation: new baseline
      tall = Math.max(tall, vv.height);
      const a = document.activeElement, field = a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable);
      const open = !!field && tall - vv.height > 120;
      const was = root.classList.contains("kb-open");
      root.classList.toggle("kb-open", open);
      root.style.setProperty("--vvh", Math.round(vv.height) + "px");
      root.style.setProperty("--kbh", Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) + "px");
      if (open && !was && a && a.getBoundingClientRect) { const r = a.getBoundingClientRect(); if (r.bottom > vv.height - 8 || r.top < 0) { try { a.scrollIntoView({ block: "center" }); } catch (e) {} } }
    }
    vv.addEventListener("resize", kb);
    document.addEventListener("focusin", () => setTimeout(kb, 60));
    document.addEventListener("focusout", () => setTimeout(kb, 60));
    kb();
  })();

  /* ================= Overlays + Android back button ================= */
  // Back-button model: every open sheet/editor, and being on a tab other than the home tab, needs one
  // history entry above the app's base entry. `cur` is how many of our entries sit at/below the current
  // position. We only ever push (never call history.back() from UI code, which races with pushState);
  // entries left over after closing something in the UI are reused by the next open, or skipped on Back.
  const overlays = [];
  let cur = 0, homeTab = "today";
  try { cur = (history.state && +history.state.fikro) || 0; } catch (e) {}
  const needed = () => overlays.length + (tab && tab !== homeTab ? 1 : 0) + (tab === "lists" && settings.listOpen ? 1 : 0);
  function syncHistory() {
    while (cur < needed()) { cur++; try { history.pushState({ fikro: cur }, ""); } catch (e) { break; } }
  }
  // One Back press = close the top sheet, else return to the home tab.
  function backAction() {
    if (overlays.length) { closeTop(true); return true; }
    if (tab === "lists" && settings.listOpen) { closeList(); return true; } // v11
    if (tab !== homeTab) { showTab(homeTab, { fromPop: true }); return true; }
    return false;
  }
  function openOverlay(el, focusEl) {
    if (overlays.indexOf(el) > -1) return;
    clearTimeout(el._hideT);
    el._ret = document.activeElement;
    el.hidden = false;
    overlays.push(el);
    $("app").setAttribute("inert", ""); $("app").setAttribute("aria-hidden", "true");
    if (el.id !== "editor") $("scrim").classList.add("is-on");
    void el.offsetWidth; // start the transition from the hidden position
    el.classList.add("is-open");
    syncHistory();
    if (focusEl) { try { focusEl.focus({ preventScroll: true }); } catch (e) { focusEl.focus(); } }
  }
  function closeOverlay(el, fromPop) {
    const i = overlays.indexOf(el); if (i < 0) return;
    overlays.splice(i, 1);
    el.classList.remove("is-open");
    el._hideT = setTimeout(() => { if (overlays.indexOf(el) < 0) el.hidden = true; }, reducedMotion() ? 0 : 300);
    if (!overlays.some((o) => o.id !== "editor")) $("scrim").classList.remove("is-on");
    if (!overlays.length) { $("app").removeAttribute("inert"); $("app").removeAttribute("aria-hidden"); }
    if (el._ret && el._ret.focus && document.contains(el._ret)) { try { el._ret.focus({ preventScroll: true }); } catch (e) {} }
  }
  // Each overlay can define how it closes (e.g. the editor saves first).
  const closers = {};
  function closeTop(fromPop) {
    const el = overlays[overlays.length - 1]; if (!el) return false;
    (closers[el.id] || ((p) => closeOverlay(el, p)))(fromPop);
    return true;
  }
  window.addEventListener("popstate", (e) => {
    cur = (e.state && +e.state.fikro) || 0;
    if (lockState.locked) return; // v8: nothing changes behind the lock; history is re-synced on unlock
    let acted = false;
    while (needed() > cur && backAction()) acted = true;
    if (acted) return;
    // Popped an entry left over from something already closed: still make this press do one thing,
    // or keep stepping back towards the base entry so Back can leave the app.
    if (!backAction() && cur > 0) { try { history.back(); } catch (er) {} }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlays.length && !lockState.locked) { e.preventDefault(); closeTop(false); } });
  $("scrim").onclick = () => closeTop(false);

  /* ================= Tabs + swipe navigation ================= */
  // v8: Android (and iOS) use swipes from the screen edges for Back; ignore gestures that start there.
  const EDGE = 24;
  const nearEdge = (x) => x < EDGE || x > (window.innerWidth || 390) - EDGE;
  // v7: views in swipe order. "tasks" is the All view; Today, Upcoming, All and Plan form the Tasks section.
  const TABS = ["today", "upcoming", "tasks", "plan", "notes", "reminders", "lists"];
  const VIEW = { today: "vToday", upcoming: "vUpcoming", tasks: "vTasks", plan: "vPlan", notes: "vNotes", reminders: "vRem", lists: "vLists" };
  const SECTION_OF = { today: "tasks", upcoming: "tasks", tasks: "tasks", plan: "tasks", notes: "notes", reminders: "reminders", lists: "lists" };
  const SUBS = ["today", "upcoming", "tasks", "plan"];
  const scrollPos = {};
  let tab = "today";
  function showTab(name, opts) {
    opts = opts || {};
    if (name === "all") name = "tasks";
    if (TABS.indexOf(name) < 0) name = "today";
    if (name === tab && !opts.force) return;
    const prev = tab, dir = TABS.indexOf(name) > TABS.indexOf(prev) ? "in-r" : "in-l";
    scrollPos[prev] = window.scrollY || 0;
    tab = name;
    TABS.forEach((t) => { const v = $(VIEW[t]); v.hidden = t !== name; v.classList.remove("in-r", "in-l", "in-rs", "in-ls", "x-pre"); });
    const sec = SECTION_OF[name];
    $$(".x-nav [data-sec]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.sec === sec)));
    if (sec === "tasks") { settings.taskSub = name; placeSubNav(name); }
    if (!opts.initial && !reducedMotion()) {
      const v = $(VIEW[name]); v.classList.add("x-pre");
      requestAnimationFrame(() => requestAnimationFrame(() => { v.classList.remove("x-pre"); if (tab === name) v.classList.add(opts.swipe ? dir + "s" : dir); }));
    }
    try { window.scrollTo(0, scrollPos[name] || 0); } catch (e) {}
    settings.lastTab = name; saveSettings();
    applyBg(!!opts.initial);
    if (!opts.initial && !opts.fromPop) syncHistory();
    fabLabel();
    if (name === "plan") { dirty.plan = false; renderPlan(true); }
    else if (dirty[name]) renderTab(name);
    if (window.__fikroTabHook) window.__fikroTabHook(name);
    try { deskSync(); } catch (e) {}
  }
  function fabLabel() {
    $("fab").setAttribute("aria-label", tab === "notes" ? "New note" : tab === "reminders" ? "New payment" : tab === "lists" ? (settings.listOpen ? "Add item" : "New list") : tab === "plan" && settings.planSeg === "goals" ? "New goal" : tab === "plan" && settings.planSeg === "projects" ? "New project" : "New task");
  }
  // Bottom nav: a section opens where you left it; tapping the current section scrolls to the top, then back to Today.
  document.querySelector(".x-nav").onclick = (e) => {
    const b = e.target.closest("button[data-sec]"); if (!b) return;
    const sec = b.dataset.sec;
    if (sec === SECTION_OF[tab]) {
      if ((window.scrollY || 0) > 8) window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
      else if (sec === "tasks" && tab !== "today") showTab("today");
      return;
    }
    showTab(sec === "tasks" ? (SUBS.indexOf(settings.taskSub) > -1 ? settings.taskSub : "today") : sec);
  };
  // Horizontal swipe on a view switches tabs (not on task rows, chip rows or fields, which have their own gestures).
  (function () {
    let sx = 0, sy = 0, st = 0, ok = false, lock = "", cv = null;
    // 14.3: listen on the whole app, so a swipe in the empty space under a short list still turns the page
    const views = $("app") || $("views");
    const settle = (v) => { if (!v) return; v.style.transition = "transform 200ms cubic-bezier(.2,.8,.2,1), opacity 200ms"; v.style.transform = ""; v.style.opacity = ""; setTimeout(() => { v.style.transition = ""; v.style.willChange = ""; }, 220); };
    views.addEventListener("touchmove", (e) => {
      if (!ok || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (!lock) { if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.5) { lock = "h"; cv = $(VIEW[tab]); cv.style.willChange = "transform"; } else if (Math.abs(dy) > 12) { lock = "v"; return; } }
      if (lock !== "h" || !cv || reducedMotion()) return;
      const i = TABS.indexOf(tab) + (dx < 0 ? 1 : -1), edge = i < 0 || i >= TABS.length;
      const m = edge ? dx * 0.15 : dx * 0.45;
      cv.style.transform = "translate3d(" + m.toFixed(1) + "px,0,0)"; cv.style.opacity = String(Math.max(0.55, 1 - Math.abs(m) / 400));
    }, { passive: true });
    views.addEventListener("touchstart", (e) => {
      ok = false;
      if (e.touches.length !== 1 || overlays.length) return;
      lock = ""; cv = null;
      if (e.target.closest(".x-task, .x-chips, input, textarea, select, .x-noswipe, .x-nav, .x-fab, .x-sheet, [role=dialog]")) return;
      if (nearEdge(e.touches[0].clientX)) return; // v8: leave the screen edges to the system Back gesture
      sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); ok = true;
    }, { passive: true });
    views.addEventListener("touchcancel", () => { ok = false; settle(cv); cv = null; }, { passive: true });
    views.addEventListener("touchend", (e) => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, ms = Date.now() - st, dragged = lock === "h";
      const v0 = cv; cv = null;
      const go = dragged ? (Math.abs(dx) > 60 || (Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, ms) > 0.35)) : !(Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2 || ms > 700);
      const i = TABS.indexOf(tab) + (dx < 0 ? 1 : -1);
      if (!go || i < 0 || i >= TABS.length) { settle(v0); return; }
      if (v0) { v0.style.transform = ""; v0.style.opacity = ""; v0.style.willChange = ""; }
      showTab(TABS[i], { swipe: dragged });
    }, { passive: true });
  })();

  /* ================= v6 keyed list rendering =================
     patchList(ul, [{k, h}]) keeps every row whose HTML did not change (no DOM rebuild, no layout churn),
     replaces changed rows, moves rows to the new order and removes rows that left. */
  const tplEl = document.createElement("template");
  function nodeFrom(h, k) { tplEl.innerHTML = h; const n = tplEl.content.firstElementChild; n._k = k; n._h = h; return n; }
  function patchList(ul, items) {
    const old = new Map(), kids = ul.children;
    for (let i = 0; i < kids.length; i++) { const el = kids[i]; if (el._k != null) old.set(el._k, el); }
    let prev = null; const keep = new Set();
    for (const it of items) {
      let el = old.get(it.k);
      if (!el || el._h !== it.h || keep.has(el)) { const n = nodeFrom(it.h, it.k); if (el && !keep.has(el)) el.replaceWith(n); el = n; }
      keep.add(el);
      const want = prev ? prev.nextSibling : ul.firstChild;
      if (want !== el) ul.insertBefore(el, want);
      prev = el;
    }
    for (let i = ul.children.length - 1; i >= 0; i--) { const el = ul.children[i]; if (!keep.has(el)) el.remove(); }
  }
  const taskItems = (list, T, o) => list.map((t) => ({ k: t.id, h: taskHTML(t, T, o) }));
  const emptyItem = (title, sub, big) => ({ k: "empty:" + title, h: emptyHTML(title, sub, big) });

  /* ================= Rendering: task cards ================= */
  const ICON = {
    cal: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>',
    rep: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>',
    note: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14M5 10h14M5 15h9" /></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" /></svg>',
    flag: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>',
    grip: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6" /><circle cx="15" cy="6" r="1.6" /><circle cx="9" cy="12" r="1.6" /><circle cx="15" cy="12" r="1.6" /><circle cx="9" cy="18" r="1.6" /><circle cx="15" cy="18" r="1.6" /></svg>'
  };
  // Only rows that are new since the last render animate in (re-renders stay still).
  const seen = new Set();
  let firstPaint = true;
  function isNew(id) { const n = !firstPaint && !seen.has(id); seen.add(id); return n; }
  /* ================= v14 Steps (subtasks) on the task card ================= */
  // A task with steps shows its progress chip as a button: tap it to open the steps right on the card and tick
  // them without opening the editor. Collapsed, the card shows the next open step. Quick add understands
  // "Office move: pack, label boxes, call the van" (title, colon, two or more steps split by commas or ;).
  const stepsOpen = new Set();
  function splitSteps(text) {
    const s = String(text || "");
    // first ": " (or Bangla ঃ) that is not part of a time like 5:30
    const m = s.match(/^(.*?\D)\s*[:ঃ]\s+(.+)$/);
    if (!m || /\d$/.test(m[1].trim()) && /^\d/.test(m[2])) return { head: s, steps: [] };
    const steps = m[2].split(/\s*[,;،]\s*/).map((x) => x.trim()).filter(Boolean).map((x) => x.slice(0, 300));
    if (steps.length < 2 || !m[1].trim()) return { head: s, steps: [] };
    return { head: m[1].trim(), steps: steps.slice(0, 30) };
  }
  function stepsFromPaste(text) {
    return String(text || "").split(/\r?\n|;/).map((x) => x.replace(/^\s*(?:[-*•▪◦]|\d+[.)]|\[[ xX]?\])\s*/, "").trim()).filter(Boolean).map((x) => x.slice(0, 300));
  }
  function stepsHTML(t) {
    if (!t.subs.length || t.done) return "";
    if (!stepsOpen.has(t.id)) {
      const nx = t.subs.find((s) => !s.done);
      return nx ? '<span class="x-nextstep"><span aria-hidden="true">↳ </span>' + esc(nx.t) + "</span>" : "";
    }
    return '<ul class="x-steps">' + t.subs.map((s) => '<li><button class="x-step' + (s.done ? " is-done" : "") + '" type="button" data-sid="' + esc(s.id) + '" aria-pressed="' + s.done + '"><i aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i><span>' + esc(s.t) + "</span></button></li>").join("") + "</ul>";
  }
  function toggleStepsOpen(id) { if (stepsOpen.has(id)) stepsOpen.delete(id); else stepsOpen.add(id); renderAll(); }
  function tickStep(t, sid, li) {
    const s = t.subs.find((x) => x.id === sid); if (!s) return;
    s.done = !s.done; vibrate(6);
    const all = t.subs.every((x) => x.done);
    if (settings.autoParent && all && !t.done) { save(); stepsOpen.delete(t.id); completeTask(t, li); return; }
    save(); renderAll();
    if (all && !t.done) toast(settings.lang === "bn" ? "সব ধাপ শেষ" : "All steps done", settings.lang === "bn" ? "কাজ শেষ করুন" : "Complete task", () => { stepsOpen.delete(t.id); completeTask(t, null); }, 6000);
  }
  function parseQuick(text, now) {
    const sp = splitSteps(text), r = parseQuick0(sp.head, now);
    if (sp.steps.length) { r.subs = sp.steps.map((t) => ({ t, done: false })); r.chips.push({ k: "subs", label: "☑ " + (settings.lang === "bn" ? bnDigits(String(sp.steps.length)) + "টি ধাপ" : sp.steps.length + " steps") }); }
    return r;
  }
  function taskHTML(t, T, o) {
    o = o || {};
    if (o.mini) return miniTaskHTML(t, T);
    const late = isLate(t, T), sd = t.subs.filter((s) => s.done).length;
    const meta = [];
    if (t.pinned && !t.done) meta.push('<span class="x-pinned" title="Pinned">📌<span class="sr">Pinned</span></span>');
    if (t.verb && VERB[t.verb] && t.verb !== "do") meta.push('<span class="x-verbic" title="' + (FOLLOWUPS[t.verb] ? "Follow-up" : VERB[t.verb].label) + '">' + VERB[t.verb].icon + '<span class="sr">' + (FOLLOWUPS[t.verb] ? "Follow-up" : VERB[t.verb].label) + "</span></span>");
    if (t.pri !== "p3") meta.push('<span class="x-pflag x-pflag--' + t.pri + '" title="' + PRI_LABEL[t.pri] + ' priority">' + ICON.flag + t.pri.toUpperCase() + '<span class="sr"> ' + PRI_LABEL[t.pri] + " priority</span></span>");
    if (t.inbox) meta.push('<span class="x-inb">Inbox</span>');
    meta.push('<span class="x-cat ' + catCls(t.tag) + (t.tag === "Misc" ? " is-default" : "") + '">' + esc(t.tag) + "</span>");
    if (t.due && !o.noDate) meta.push('<span class="x-when' + (late ? " x-late" : "") + '">' + ICON.cal + (late ? "Overdue · " : "") + esc(fmtWhen(t, T)) + "</span>");
    else if (t.time && o.noDate) meta.push('<span class="x-when' + (late ? " x-late" : "") + '">' + (late ? "Overdue · " : "") + fmtTime(t.time) + "</span>");
    if (t.rec) meta.push('<span title="Repeats ' + t.rec + '">' + ICON.rep + t.rec + "</span>");
    if (o.bell && t.time) meta.push('<span title="Reminder">🔔' + (t.lead ? " " + (t.lead === 60 ? "1 h" : t.lead + " min") + " before" : "<span class=\"sr\"> at the time</span>") + "</span>");
    const pj = findProject(t.project); if (pj) meta.push('<span class="x-proj" title="Project">📁 ' + esc(pj.name) + "</span>");
    if (t.subs.length) meta.push('<button class="x-prog" type="button" aria-expanded="' + stepsOpen.has(t.id) + '" title="Steps done" aria-label="' + (stepsOpen.has(t.id) ? "Hide steps" : "Show steps") + " (" + sd + "/" + t.subs.length + ')"><i style="--p:' + Math.round((sd / t.subs.length) * 100) + '%"></i>' + sd + "/" + t.subs.length + "</button>");
    if (t.notes) meta.push('<span title="Has notes">' + ICON.note + "</span>");
    return '<li class="x-task ' + catCls(t.tag) + (t.done ? " is-done" : "") + (t.pinned && !t.done ? " is-pinned" : "") + (isNew(t.id) ? " is-new" : "") + '" data-id="' + esc(t.id) + '">' +
      '<div class="x-task__bg" aria-hidden="true"><span class="l">✓ Done</span><span class="r">Delete</span></div>' +
      '<div class="x-task__card">' +
      '<button class="x-check" type="button" aria-label="' + (t.done ? "Mark not done: " : "Complete: ") + esc(t.title) + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button>' +
      '<div class="x-task__body" role="button" tabindex="0"><span class="sr">Edit task: </span><span class="x-task__title">' + esc(t.title) + '</span><div class="x-meta">' + meta.join("") + "</div>" + stepsHTML(t) + "</div>" +
      (t.done ? "" : '<button class="x-star" type="button" aria-pressed="' + !!t.focus + '" aria-label="' + (t.focus ? "Remove from Top 3 focus" : "Add to Top 3 focus") + '">' + ICON.star + "</button>") +
      (o.drag ? '<span class="x-handle" aria-hidden="true" title="Drag to reorder">' + ICON.grip + "</span>" : "") +
      "</div></li>";
  }
  function miniTaskHTML(t, T) {
    const late = isLate(t, T);
    return '<li class="x-task x-task--mini ' + catCls(t.tag) + '" data-id="' + esc(t.id) + '"><div class="x-task__card">' +
      '<button class="x-check" type="button" aria-label="Complete: ' + esc(t.title) + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button>' +
      '<div class="x-task__body" role="button" tabindex="0"><span class="sr">Edit task: </span><span class="x-task__title">' + esc(t.title) + '</span><div class="x-meta">' +
      (t.pri !== "p3" ? '<span class="x-pflag x-pflag--' + t.pri + '">' + t.pri.toUpperCase() + "</span>" : "") + (t.due ? '<span class="' + (late ? "x-late" : "") + '">' + esc(fmtDue(t.due, T)) + "</span>" : "") + "</div></div></div></li>";
  }
  function emptyHTML(title, sub, big) { return '<li class="x-empty' + (big ? " x-empty--big" : "") + '">' + (big ? '<span class="em">' + big + "</span>" : "") + "<b>" + esc(title) + "</b>" + esc(sub || "") + "</li>"; }

  /* ================= Rendering: Today ================= */
  function renderQuote() {
    const T = todayIso(), base = Math.floor(fromIso(T).getTime() / DAY);
    const parts = QUOTES[(base + settings.quote) % QUOTES.length].split(" — ");
    $("quote").textContent = "“" + parts[0] + "”" + (parts[1] ? " — " + parts[1] : "");
  }
  $("quote").onclick = () => {
    const q = $("quote"); q.classList.add("is-fade");
    setTimeout(() => { settings.quote = (settings.quote + 1) % QUOTES.length; saveSettings(); renderQuote(); q.classList.remove("is-fade"); }, reducedMotion() ? 0 : 180);
  };
  function renderToday() {
    const now = clock(), T = iso(now);
    renderGreeting();
    const h = hijri(now), detailed = settings.layout === "detailed";
    root.classList.toggle("is-detailed", detailed);
    $("todayDate").innerHTML = esc(now.toLocaleDateString(DLOC(), { weekday: "long", day: "numeric", month: "long" })) + (h ? ' <span class="x-hijri">· ' + esc(h) + "</span>" : "");
    // Progress: done today vs still open for today (incl. overdue)
    const doneToday = state.tasks.filter((t) => t.done && t.doneAt && iso(new Date(t.doneAt)) === T).length;
    const logged = dayTotal(T), dn = Math.max(doneToday, logged);
    const open = openToday(T).length, total = dn + open;
    const sk = streak(T);
    $("heroStats").innerHTML = sk ? '<span class="x-hs">🔥 ' + sk + "-day streak</span>" : "";
    if (detailed) {
      renderQuote();
      $("ring").style.strokeDashoffset = String(188.5 * (1 - (total ? dn / total : 0)));
      $("ringTxt").textContent = dn + "/" + total;
      $("ringWrap").setAttribute("aria-label", "Today's progress: " + dn + " of " + total + " done");
      $("doneToday").textContent = dn;
      $("streak").textContent = (sk ? "🔥 " : "") + sk;
      $("streakLbl").textContent = sk ? "day streak" : "streak · finish one today";
    }
    renderFirstRun(); renderInstallBanner(); renderInboxChip(); renderInsights(now); renderNextUp(now); renderDeen(now); renderBillLine(now);
    $("glance").hidden = $("nextUp").hidden && $("deenLine").hidden && $("billLine").hidden; // v9: one card for what is next
    // Focus
    const focus = pinFirst(sortGroup("today", openFocus()));
    $("focusN").textContent = focus.length + "/3";
    patchList($("focusList"), focus.length ? taskItems(focus, T) : [emptyItem("Pick your Top 3", "Tap ☆ on up to three tasks that matter most today.")]);
    // Overdue + today (focus tasks only appear in Top 3)
    const over = pinFirst(sortGroup("overdue", state.tasks.filter((t) => !t.done && !t.focus && t.due && t.due < T)));
    $("secOverdue").hidden = !over.length; $("overN").textContent = over.length;
    // Today stays short: at most 10 overdue and 40 due-today rows; the rest are one tap away in Tasks.
    patchList($("overList"), taskItems(over.slice(0, 10), T).concat(over.length > 10 ? [{ k: "more-over", h: '<li class="x-more-li"><button type="button" class="x-link" data-gotasks="1">See all ' + over.length + " overdue in Tasks</button></li>" }] : []));
    const td = pinFirst(sortGroup("today", state.tasks.filter((t) => !t.done && !t.focus && t.due === T)));
    $("todayN").textContent = td.length;
    patchList($("todayList"), td.length ? taskItems(td.slice(0, 40), T, { noDate: true }).concat(td.length > 40 ? [{ k: "more-today", h: '<li class="x-more-li"><button type="button" class="x-link" data-gotasks="1">See all ' + td.length + " in Tasks</button></li>" }] : []) :
      [open || dn ? emptyItem(dn && !open ? "All done for today. Alhamdulillah! 🎉" : "Nothing else due today", dn && !open ? "Rest, or get ahead on tomorrow." : "") : emptyItem("A clear day", "Add something above, or enjoy the calm.")]);
    if (detailed) renderWeek(T); // v7: the next days live in Tasks → Upcoming
    renderNudge();
    renderPlanStrip();
    renderLinks();
    renderShutdownCta(now);
  }
  function renderWeek(T) {
    const ws = weekStartIso(T), by = {}, days = [];
    let total = 0, lastWeek = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), o = state.log[d] || {};
      let n = 0; Object.keys(o).forEach((c) => { by[c] = (by[c] || 0) + o[c]; n += o[c]; });
      if (d <= T) total += n;
      days.push({ d, n });
    }
    for (let i = 1; i <= 7; i++) lastWeek += dayTotal(addDays(ws, -i));
    const max = Math.max(1, ...CATS.map((c) => by[c] || 0)), dmax = Math.max(1, ...days.map((x) => x.n));
    const cats = CATS.filter((c) => by[c]);
    const diff = total - lastWeek;
    $("weekStats").innerHTML =
      '<div class="x-week__top"><b>' + total + "</b><span>completed this week</span>" + (lastWeek || total ? "<em>" + (diff >= 0 ? "+" : "") + diff + " vs last week</em>" : "") + "</div>" +
      (cats.length ? '<div class="x-bars">' + cats.map((c) => '<div class="x-bar ' + catCls(c) + '"><span>' + c + '</span><i style="--w:' + (by[c] / max).toFixed(3) + '"></i><span>' + by[c] + "</span></div>").join("") + "</div>"
        : '<p class="x-hint" style="margin:0">Complete a task and it shows up here. Every small win counts.</p>') +
      '<div class="x-days" aria-hidden="true">' + days.map((x) => '<div class="' + (x.d === T ? "is-today" : "") + '"><i style="--h:' + Math.round((x.n / dmax) * 36) + 'px"></i>' + fromIso(x.d).toLocaleDateString(DLOC(), { weekday: "narrow" }) + "</div>").join("") + "</div>";
  }
  function needsBackupNudge() {
    if (!(state.tasks.length || state.notes.length || state.goals.length)) return false;
    const last = Math.max(settings.lastExport || 0, settings.since || 0);
    return Date.now() - last > 14 * DAY && Date.now() > (settings.snooze || 0);
  }
  function renderNudge() {
    $("nudge").innerHTML = needsBackupNudge() ? '<div class="x-card x-nudge x-sec"><span style="font-size:24px" aria-hidden="true">💾</span><p><b>Time for a backup</b>' + (settings.lastExport ? "Last export was " + Math.floor((Date.now() - settings.lastExport) / DAY) + " days ago." : "You haven't exported a backup yet.") + '</p><button class="x-go" type="button" id="nudgeGo">Export</button><button class="x-link" type="button" id="nudgeLater">Later</button></div>' : "";
  }
  $("nudge").onclick = (e) => {
    if (e.target.id === "nudgeGo") { exportBackup(); toast("Backup downloaded"); }
    else if (e.target.id === "nudgeLater") { settings.snooze = Date.now() + 3 * DAY; saveSettings(); renderNudge(); }
  };
  $("vToday").addEventListener("click", (e) => { if (e.target.closest("[data-gotasks]")) showTab("tasks"); });

  /* ================= Rendering: Tasks ================= */
  let catFilter = "";
  $("catFilters").innerHTML = '<button class="x-chip" type="button" data-c="" aria-pressed="true">All</button>' +
    CATS.map((c) => '<button class="x-chip ' + catCls(c) + '" type="button" data-c="' + c + '" aria-pressed="false"><i class="d"></i>' + c + "</button>").join("");
  function setCatFilter(c) {
    catFilter = c;
    $$("#catFilters button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.c === c));
    renderTasks(); renderPinChips();
  }
  $("catFilters").onclick = (e) => { const b = e.target.closest("button"); if (b) setCatFilter(b.dataset.c); };
  let tSearchT = 0;
  $("tSearch").oninput = () => { clearTimeout(tSearchT); tSearchT = setTimeout(renderTasks, 80); };
  let priFilter = "";
  const expanded = {}; // group -> showing all rows
  const GROUP_CAP = 50; // rows rendered per group before "Show more" (keeps 2,000+ task lists fast)
  $("priFilters").innerHTML = PRIS.map((p) => '<button class="x-chip x-chip--' + p + '" type="button" data-p="' + p + '" aria-pressed="false">' + ICON.flag + p.toUpperCase() + " " + PRI_LABEL[p] + "</button>").join("");
  $("priFilters").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; priFilter = priFilter === b.dataset.p ? "" : b.dataset.p; $$("#priFilters button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.p === priFilter)); renderTasks(); renderPinChips(); };
  $("tView").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; settings.tasksView = b.dataset.v; saveSettings(); renderTasks(); };
  function filteredTasks() {
    const q = $("tSearch").value.trim();
    let ids = null;
    if (q) ids = new Set(searchRun(q, { types: ["task"], limit: 1e6 }).map((r) => r.id));
    return state.tasks.filter((t) => (!ids || ids.has(t.id)) && (!catFilter || t.tag === catFilter) && (!priFilter || t.pri === priFilter));
  }
  function sectionFor(container, k) {
    let sec = container.querySelector(':scope > [data-k="' + k + '"]');
    if (!sec) {
      sec = document.createElement("section"); sec.dataset.k = k;
      sec.innerHTML = '<h2 class="x-sec__h"><b></b><span class="n"></span></h2><ul class="x-list js-tasks" data-group="' + k + '"></ul><button class="x-link x-morebtn" type="button" data-more="' + k + '" hidden></button>';
    }
    return sec;
  }
  function renderGroups(container, groups) {
    let prev = null; const keep = new Set();
    groups.forEach((g) => {
      const sec = sectionFor(container, g.k); keep.add(sec);
      sec.className = "x-sec" + (g.late ? " x-sec--late" : "") + (g.cls ? " " + g.cls : "");
      sec.querySelector("h2 b").textContent = g.label; sec.querySelector("h2 .n").textContent = g.list.length;
      const cap = g.cap || GROUP_CAP, all = !!expanded[g.k] || g.list.length <= cap, shown = all ? g.list : g.list.slice(0, cap);
      patchList(sec.querySelector("ul"), taskItems(shown, g.T, g.o));
      const more = sec.querySelector(".x-morebtn"); more.hidden = all; if (!all) more.textContent = "Show " + (g.list.length - cap) + " more";
      const want = prev ? prev.nextSibling : container.firstChild;
      if (want !== sec) container.insertBefore(sec, want);
      prev = sec;
    });
    Array.from(container.children).forEach((el) => { if (!keep.has(el)) el.remove(); });
  }
  $("taskGroups").addEventListener("click", (e) => { const b = e.target.closest("[data-more]"); if (b) { expanded[b.dataset.more] = true; renderTasks(); } });
  // Eisenhower: important = P1/P2 or Top 3; urgent = P1, overdue, or due by tomorrow.
  function quadrantOf(t, T) {
    const imp = t.pri === "p1" || t.pri === "p2" || t.focus, urg = t.pri === "p1" || (!!t.due && t.due <= addDays(T, 1));
    return imp && urg ? "do" : imp ? "plan" : urg ? "delegate" : "drop";
  }
  const QUADS = [["do", "Do first", "Urgent · important"], ["plan", "Schedule", "Important, not urgent"], ["delegate", "Delegate or batch", "Urgent, less important"], ["drop", "Later / drop", "Neither"]];
  function renderTasks() {
    const T = todayIso(), view = settings.tasksView;
    $$("#tView button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === view));
    const list = filteredTasks();
    const filtering = !!($("tSearch").value.trim() || catFilter || priFilter);
    const open = list.filter((t) => !t.done);
    const wrap = $("taskGroups");
    wrap.classList.toggle("x-matrix", view === "matrix");
    if (!open.length) {
      wrap.classList.remove("x-matrix");
      wrap.innerHTML = '<ul class="x-list x-sec">' + (filtering ? emptyHTML("No tasks match", "Try another word, category or priority.") : emptyHTML("All clear!", "Tap + to add a task. Try “Pay bills fri #finance !2”.", "🌿")) + "</ul>";
    } else if (view === "matrix") {
      const q = { do: [], plan: [], delegate: [], drop: [] };
      open.forEach((t) => q[quadrantOf(t, T)].push(t));
      Object.keys(q).forEach((k) => q[k].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || rank[a.pri] - rank[b.pri] || (a.due || "9").localeCompare(b.due || "9") || a.order - b.order));
      if (wrap.querySelector(".x-sec > ul.x-list:not([data-group])")) wrap.innerHTML = "";
      renderGroups(wrap, QUADS.map(([k, label, sub]) => ({ k: "q-" + k, label, list: q[k], T, o: { mini: true }, cap: 5, cls: "x-quad x-quad--" + k + (q[k].length ? "" : " is-empty"), sub })));
      QUADS.forEach(([k, , sub]) => { const h = wrap.querySelector('[data-k="q-' + k + '"] h2'); if (h && !h.querySelector("small")) h.insertAdjacentHTML("beforeend", "<small>" + sub + "</small>"); });
    } else if (view === "priority") {
      if (wrap.querySelector(".x-sec > ul.x-list:not([data-group])")) wrap.innerHTML = "";
      const by = { p1: [], p2: [], p3: [], p4: [] }, pins = open.filter((t) => t.pinned);
      open.forEach((t) => { if (!t.pinned) by[t.pri].push(t); });
      Object.keys(by).forEach((k) => by[k].sort((a, b) => (a.due || "9999") .localeCompare(b.due || "9999") || (a.time || "99").localeCompare(b.time || "99") || a.order - b.order));
      renderGroups(wrap, (pins.length ? [{ k: "pinned", label: "📌 Pinned", list: sortPinned(pins, T), T, o: {} }] : []).concat(PRIS.filter((p) => by[p].length).map((p) => ({ k: p, label: p.toUpperCase() + " · " + PRI_LABEL[p], list: by[p], T, o: {}, late: p === "p1", cls: "x-sec--" + p }))));
    } else {
      if (wrap.querySelector(".x-sec > ul.x-list:not([data-group])")) wrap.innerHTML = "";
      // v7: pinned tasks float to the top in their own group.
      const pins = open.filter((t) => t.pinned), g = grouped(open.filter((t) => !t.pinned), T);
      renderGroups(wrap, (pins.length ? [{ k: "pinned", label: "📌 Pinned", list: sortPinned(pins, T), T, o: {} }] : []).concat(GROUPS.filter(([k]) => g[k].length).map(([k, label]) => ({ k, label, list: g[k], T, late: k === "overdue", o: { drag: !!DRAGGABLE[k] && !filtering, noDate: k === "today" || k === "tomorrow" } }))));
    }
    const doneList = sortGroup("done", list.filter((t) => t.done));
    $("doneSec").hidden = !doneList.length;
    $("doneN").textContent = doneList.length;
    patchList($("doneList"), taskItems(doneList.slice(0, 200), T));
    const allOpen = state.tasks.filter((t) => !t.done).length;
    $("tasksCount").textContent = allOpen + " open";
    $("swipeTip").hidden = settings.tipSeen || !allOpen;
    renderBadge(); paintPinBtn();
  }
  const sortPinned = (list, T) => list.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || (a.time || "99").localeCompare(b.time || "99") || rank[a.pri] - rank[b.pri] || a.order - b.order);
  $("tipX").onclick = () => { settings.tipSeen = true; saveSettings(); $("swipeTip").hidden = true; };
  $("clearDone").onclick = (e) => {
    e.preventDefault(); e.stopPropagation();
    const gone = state.tasks.filter((t) => t.done); if (!gone.length) return;
    const at = nowMs(), entries = gone.map((t) => ({ kind: "task", at, item: t }));
    state.tasks = state.tasks.filter((t) => !t.done); state.archive = state.archive.concat(entries); save(); renderAll();
    toast("Archived " + gone.length + " completed", "Undo", () => {
      const set = new Set(entries); state.archive = state.archive.filter((x) => !set.has(x));
      const ids = new Set(state.tasks.map((t) => t.id)); gone.forEach((t) => { if (!ids.has(t.id)) state.tasks.push(t); });
      save(); renderAll(); toast("Restored");
    });
  };
  // Restore an older array of tasks while keeping anything added (and dropping anything deleted) since.
  function mergeBack(before) {
    const now = new Set(state.tasks.map((t) => t.id)), ids = new Set(before.map((t) => t.id));
    return before.filter((t) => t.done || now.has(t.id)).concat(state.tasks.filter((t) => !ids.has(t.id)));
  }

  // v6: render only the visible tab; the others re-render when shown.
  const dirty = { today: true, upcoming: true, tasks: true, plan: true, notes: true, reminders: true, lists: true };
  function renderTab(k) { dirty[k] = false; if (k === "today") renderToday(); else if (k === "upcoming") renderUpcoming(); else if (k === "tasks") renderTasks(); else if (k === "notes") renderNotes(); else if (k === "reminders") renderReminders(); else if (k === "lists") renderLists(); else renderPlan(); }
  function renderAll() { TABS.forEach((k) => { dirty[k] = true; }); if (tab) renderTab(tab); renderBadge(); renderBillBadge(); renderPinChips(); }
  function renderEverything() { TABS.forEach(renderTab); renderBadge(); renderBillBadge(); }
  function renderBadge() { const T = todayIso(); let n = 0; for (const t of state.tasks) if (!t.done && t.due && t.due < T) n++; $("lateBadge").setAttribute("data-n", n); appBadge(T); }
  // v8: installed app icon shows overdue tasks + overdue payments (Android/desktop Chrome, iOS 16.4+ home-screen apps).
  let lastAppBadge = -1;
  function appBadge(T) {
    if (!("setAppBadge" in navigator)) return;
    let n = 0; for (const t of state.tasks) if (!t.done && t.due && t.due < T) n++;
    n += state.bills.filter((b) => billStatus(b, T) === "overdue").length;
    if (n === lastAppBadge) return; lastAppBadge = n;
    try { (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); } catch (e) {}
  }

  /* ================= Task actions (shared by all lists) ================= */
  function completeTask(t, li) {
    const T = todayIso(), wasToday = t.due && t.due <= T, wasFocus = t.focus;
    const spawned = setDone(t, true);
    vibrate(15);
    if (li) li.classList.add("is-done");
    const allDone = wasToday && !openToday(T).length;
    const after = () => renderAll();
    setTimeout(after, li ? 380 : 0);
    const won = checkGoalsAchieved();
    const undo = () => { setDone(t, false); won.forEach((g) => { g.status = "active"; g.achievedAt = 0; }); save(); renderAll(); toast("Marked not done"); };
    if (won.length) { celebrateGoal(won[0], undo); return spawned; }
    if (allDone) { confetti(60); vibrate([12, 60, 24]); toast("All done for today! 🎉", "Undo", undo); }
    else if (wasFocus) { confetti(28); toast("Focus task done. Keep going! ⭐", "Undo", undo); }
    else toast(spawned ? "Done · next " + dueWord(spawned.due, T) : "Done ✓", "Undo", undo);
    return spawned;
  }
  // v7: deleting moves the task to the Trash (30 days); Undo puts it back where it was.
  function deleteTask(t, li) {
    if (state.tasks.indexOf(t) < 0) return;
    const wasFocus = t.focus, undo = toBin("task", t, "trash");
    vibrate(10);
    if (li) { li.classList.add("is-out"); setTimeout(renderAll, 220); } else renderAll();
    toast("Moved to Trash", "Undo", () => { if (undo()) { if (wasFocus && openFocus().length < 3) t.focus = true; save(); renderAll(); toast("Task restored"); } }, 5000);
  }
  function archiveTask(t) {
    const undo = toBin("task", t, "archive"); renderAll();
    toast("Archived", "Undo", () => { if (undo()) { renderAll(); toast("Task restored"); } }, 5000);
  }
  let suppressClick = 0;
  document.addEventListener("click", (e) => {
    const li = e.target.closest(".js-tasks .x-task"); if (!li) return;
    if (Date.now() < suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
    const t = findTask(li.dataset.id); if (!t) return;
    if (e.target.closest(".x-prog")) { e.preventDefault(); e.stopPropagation(); toggleStepsOpen(t.id); return; }
    const stp = e.target.closest(".x-step"); if (stp) { e.preventDefault(); e.stopPropagation(); tickStep(t, stp.dataset.sid, li); return; }
    if (e.target.closest(".x-check")) {
      if (t.done) { setDone(t, false); li.classList.remove("is-done"); renderAll(); toast("Marked not done"); }
      else completeTask(t, li);
    } else if (e.target.closest(".x-star")) {
      if (toggleFocus(t)) renderAll();
    } else if (e.target.closest(".x-task__body")) openTaskSheet(t);
  }, true);
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("x-task__body") && !e.target.closest(".x-step, .x-prog")) {
      e.preventDefault(); const t = findTask(e.target.closest(".x-task").dataset.id); if (t) openTaskSheet(t);
    }
  });

  /* ---- Gestures on task rows: swipe right = complete, left = delete, long-press/handle = reorder ---- */
  const SWIPE = 90;
  let g = null;
  function endGesture() { if (g) clearTimeout(g.lp); g = null; }
  document.addEventListener("pointerdown", (e) => {
    if (overlays.length || (e.button != null && e.button > 0)) return;
    const li = e.target.closest(".js-tasks .x-task"); if (!li) return;
    if (e.target.closest(".x-check, .x-star, .x-step, .x-prog")) return;
    if (e.pointerType === "touch" && nearEdge(e.clientX)) return; // v8: edge swipe = system Back
    const handle = !!e.target.closest(".x-handle");
    const ul = li.parentElement;
    g = { li, ul, id: li.dataset.id, x0: e.clientX, y0: e.clientY, mode: null, pid: e.pointerId, card: li.querySelector(".x-task__card"), canDrag: !!li.querySelector(".x-handle"), dx: 0, dy: 0 };
    if (handle && g.canDrag) { e.preventDefault(); startDrag(); }
    else if (g.canDrag && e.pointerType !== "mouse") { const gg = g; g.lp = setTimeout(() => { if (g === gg && !g.mode) startDrag(); }, 450); }
  });
  document.addEventListener("pointermove", (e) => {
    if (!g || e.pointerId !== g.pid) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    g.dx = dx; g.dy = dy;
    if (!g.mode) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      clearTimeout(g.lp);
      if (Math.abs(dx) > Math.abs(dy) * 1.3) { g.mode = "swipe"; g.li.classList.add("is-swiping"); try { g.li.setPointerCapture(g.pid); } catch (er) {} }
      else { endGesture(); return; } // vertical: let the page scroll
    }
    if (g.mode === "swipe") {
      const done = g.li.classList.contains("is-done");
      const x = done && dx > 0 ? dx * 0.25 : dx; // no "complete" on done rows
      g.card.style.transform = "translateX(" + x + "px)";
      g.li.dataset.dir = dx > 0 ? "right" : "left";
      g.li.classList.toggle("is-armed", Math.abs(x) > SWIPE);
      if (Math.abs(x) > SWIPE && !g.buzzed) { g.buzzed = true; vibrate(8); } else if (Math.abs(x) <= SWIPE) g.buzzed = false;
    } else if (g.mode === "drag") dragMove(e);
  });
  function finishPointer(e, cancel) {
    if (!g || (e && e.pointerId !== g.pid)) return;
    const cur = g;
    clearTimeout(cur.lp);
    if (cur.mode === "swipe") {
      suppressClick = Date.now() + 350;
      const t = findTask(cur.id), dx = cur.dx;
      cur.li.classList.remove("is-armed");
      const done = cur.li.classList.contains("is-done");
      if (!cancel && t && dx > SWIPE && !done) {
        cur.card.style.transform = "translateX(110%)";
        setTimeout(() => { cur.li.classList.remove("is-swiping"); completeTask(t, null); }, 180);
      } else if (!cancel && t && dx < -SWIPE) {
        cur.card.style.transform = "translateX(-110%)";
        setTimeout(() => deleteTask(t, null), 180);
      } else {
        cur.card.style.transform = "";
        setTimeout(() => { cur.li.classList.remove("is-swiping"); delete cur.li.dataset.dir; }, 240);
      }
    } else if (cur.mode === "drag") { suppressClick = Date.now() + 350; dragEnd(cancel); }
    g = null;
  }
  document.addEventListener("pointerup", (e) => finishPointer(e, false));
  document.addEventListener("pointercancel", (e) => finishPointer(e, true));
  // While dragging, stop the page from scrolling under the finger.
  document.addEventListener("touchmove", (e) => { if (g && g.mode === "drag") e.preventDefault(); }, { passive: false });
  document.addEventListener("contextmenu", (e) => { if (g && e.target.closest(".x-task")) e.preventDefault(); });

  function startDrag() {
    g.mode = "drag";
    g.items = $$(":scope > .x-task", g.ul);
    g.rects = g.items.map((x) => x.getBoundingClientRect());
    g.idx = g.items.indexOf(g.li);
    const r = g.rects[g.idx] || { height: 60 };
    g.step = r.height + 8;
    g.target = g.idx;
    g.li.classList.add("is-drag");
    g.items.forEach((x) => { if (x !== g.li) x.classList.add("is-shift"); });
    try { g.li.setPointerCapture(g.pid); } catch (e) {}
    vibrate(12);
  }
  function dragMove(e) {
    const dy = e.clientY - g.y0;
    g.li.style.transform = "translateY(" + dy + "px) scale(1.02)";
    let target = g.idx + Math.round(dy / g.step);
    target = Math.max(0, Math.min(g.items.length - 1, target));
    g.target = target;
    g.items.forEach((x, i) => {
      if (x === g.li) return;
      let s = 0;
      if (i > g.idx && i <= target) s = -g.step;
      else if (i < g.idx && i >= target) s = g.step;
      x.style.transform = s ? "translateY(" + s + "px)" : "";
    });
    // Auto-scroll near the edges.
    if (e.clientY < 70) window.scrollBy(0, -10); else if (e.clientY > window.innerHeight - 120) window.scrollBy(0, 10);
  }
  function dragEnd(cancel) {
    g.items.forEach((x) => { x.style.transform = ""; x.classList.remove("is-shift", "is-drag"); });
    if (!cancel && g.target !== g.idx) {
      const others = g.items.filter((x) => x !== g.li);
      const before = others[g.target]; // element now at target position (after removal)
      reorder(g.id, before ? before.dataset.id : null);
      vibrate(8);
    }
    renderAll();
  }

  /* ================= Quick-add sheet (Task / Note) ================= */
  function fillTagSelect(sel, value, auto) {
    sel.innerHTML = (auto ? '<option value="">Auto (' + DEFAULT_CAT + ")</option>" : "") + CATS.map((c) => "<option>" + c + "</option>").join("");
    sel.value = auto ? value || "" : mapCat(value || DEFAULT_CAT);
  }
  let addMode = "task", qPri = "", addedCount = 0;
  function setAddMode(m) {
    addMode = m;
    $("mTask").setAttribute("aria-pressed", m === "task"); $("mNote").setAttribute("aria-pressed", m === "note");
    $("addTask").hidden = m !== "task"; $("addNote").hidden = m !== "note";
    const f = m === "task" ? $("qInput") : $("nqText");
    try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  function resetAdv() {
    $("qDue").value = ""; $("qTime").value = ""; $("qTag").value = ""; $("qRec").value = ""; qPri = "";
    $$("#qPri button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === ""));
  }
  function openAdd(mode) {
    addedCount = 0; $("qAdded").textContent = ""; $("nqAdded").textContent = "";
    $("qInput").value = ""; $("qChips").innerHTML = ""; $("nqText").value = ""; resetAdv(); $("qMore").open = false;
    openOverlay($("addSheet"), null);
    setAddMode(mode || "task");
  }
  $("mTask").onclick = () => setAddMode("task");
  $("mNote").onclick = () => setAddMode("note");
  $("fab").onclick = () => {
    if (tab === "notes") openAdd("note");
    else if (tab === "reminders") openBillSheet(null);
    else if (tab === "lists") { if (settings.listOpen && $("lAdd")) { try { $("lAdd").focus(); $("lAdd").scrollIntoView({ block: "center" }); } catch (e) {} } else newList(); }
    else if (tab === "plan" && settings.planSeg === "goals") openGoalSheet(null);
    else if (tab === "plan" && settings.planSeg === "projects") openProjSheet(null);
    else openAdd("task");
  };
  $("qPri").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; qPri = b.dataset.p; $$("#qPri button").forEach((x) => x.setAttribute("aria-pressed", x === b)); };
  function liveChips(input, out) {
    const p = parseQuick(input.value), vk = presets[input.id], x = vk && VERB[vk];
    // v7: a verb chosen from the chips shows what it pre-sets (typed tokens still win).
    if (x && input.value.trim()) { if (x.tag && !p.tag) p.chips.push({ k: "tag", label: x.tag, cls: "x-cat " + catCls(x.tag) }); if (x.pri && !p.pri) p.chips.push({ k: "pri", label: "⚑ " + x.pri.toUpperCase() + " " + PRI_LABEL[x.pri], cls: "x-pc--" + x.pri }); if (FOLLOWUPS[x.k]) p.chips.push({ k: "verb", label: x.icon + " Follow-up" }); }
    out.innerHTML = input.value.trim() ? chipsHTML(p.chips) : ""; return p;
  }
  $("qInput").oninput = () => liveChips($("qInput"), $("qChips"));
  function saveQuick() {
    const raw = $("qInput").value.trim();
    if (!raw) { $("qInput").focus(); toast("Type a task first"); return null; }
    const p = parseQuick(raw);
    if (!p.title) { toast("Add a few words for the task"); return null; }
    // Explicit "More options" win over parsed shortcuts.
    if ($("qDue").value) p.due = $("qDue").value;
    if ($("qTime").value) { p.time = $("qTime").value; if (!p.due) p.due = todayIso(); }
    if ($("qTag").value) p.tag = $("qTag").value;
    if (qPri) p.pri = normPri(qPri);
    if ($("qRec").value) { p.rec = $("qRec").value === "none" ? "" : $("qRec").value; if (p.rec && !p.due) p.due = todayIso(); }
    applyVerb(p, qSug.preset());
    const res = addTaskFrom(p);
    qSug.clear();
    addedCount++;
    $("qInput").value = ""; $("qChips").innerHTML = ""; resetAdv();
    $("qAdded").textContent = "✓ Added “" + res.task.title + "”" + (res.task.due ? " · " + fmtWhen(res.task, todayIso()) : res.task.inbox ? " · to Inbox" : "") + (addedCount > 1 ? " · " + addedCount + " added" : "");
    if (res.focusFull) toast("Added. Top 3 is full, so it isn't starred.");
    else offerTrack(res.task, "Added");
    vibrate(8);
    renderAll(); checkReminders();
    if (res.task.time) askNotifPermission();
    $("qInput").focus();
    return res.task;
  }
  $("qSave").onclick = saveQuick; // Enter is handled by the suggestion controller (v7)
  $("qTime").addEventListener("change", function () { if (this.value) askNotifPermission(); });

  // Quick note
  function saveQuickNote() {
    const txt = $("nqText").value.replace(/\s+$/, "");
    if (!txt.trim()) { $("nqText").focus(); toast("Write something first"); return null; }
    const lines = txt.split("\n"), first = lines[0].trim();
    const titled = lines.length > 1 && first.length <= 60;
    const n = { id: uid(), title: titled ? first : "", label: "", body: titled ? lines.slice(1).join("\n").replace(/^\n+/, "") : txt, color: COLORS[state.notes.length % COLORS.length], pinned: false, updated: Date.now() };
    state.notes.push(n); save(); renderNotes();
    $("nqText").value = ""; $("nqAdded").textContent = "✓ Saved to Notes";
    vibrate(8);
    return n;
  }
  $("nqSave").onclick = saveQuickNote;
  $("tpls").innerHTML = TEMPLATES.map((t) => '<button class="x-tpl" type="button" data-t="' + t.id + '" style="background:var(--x-' + t.color + ')"><b>' + esc(t.name) + "</b><span>" + esc(t.desc) + "</span></button>").join("");
  $("tpls").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const tpl = TEMPLATES.find((x) => x.id === b.dataset.t);
    const typed = $("nqText").value.trim();
    // Swap sheet -> editor; it reuses the sheet's history entry (Back then closes the editor).
    closeOverlay($("addSheet"), true);
    openEditor(null, tpl, typed);
  };

  // Today capture box (defaults to today)
  $("capInput").oninput = () => {
    const p = liveChips($("capInput"), $("capChips"));
    if ($("capInput").value.trim() && !p.due) $("capChips").insertAdjacentHTML("afterbegin", '<span class="x-pc">📅 Today</span>');
  };
  function saveCapture() {
    const raw = $("capInput").value.trim();
    if (!raw) { $("capInput").focus(); toast("Type a task first"); return null; }
    const p = parseQuick(raw);
    if (!p.title) { toast("Add a few words for the task"); return null; }
    applyVerb(p, capSug.preset());
    const res = addTaskFrom(p, { due: todayIso(), noInbox: true });
    $("capInput").value = ""; $("capChips").innerHTML = ""; capSug.clear();
    if (!offerTrack(res.task, "Added · " + fmtWhen(res.task, todayIso()))) toast("Added · " + fmtWhen(res.task, todayIso()));
    vibrate(8); renderAll(); checkReminders();
    if (res.task.time) askNotifPermission();
    return res.task;
  }
  $("capGo").onclick = saveCapture; // Enter is handled by the suggestion controller (v7)

  /* ================= Edit task sheet ================= */
  let editingTask = null, draft = null, ePriVal = "med";
  function pressPri(group, val) { $$("button", group).forEach((x) => x.setAttribute("aria-pressed", x.dataset.p === val)); }
  function renderSubs() {
    const d = draft.subs.filter((s) => s.done).length;
    $("eSubN").textContent = draft.subs.length ? d + "/" + draft.subs.length : "";
    $("eSubs").innerHTML = draft.subs.map((s, i) => '<li class="x-sub' + (s.done ? " is-done" : "") + '" data-i="' + i + '"><button class="x-check" type="button" aria-label="' + (s.done ? "Mark step not done" : "Mark step done") + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button><input type="text" value="' + esc(s.t) + '" aria-label="Step" /><button class="x-rm" type="button" aria-label="Remove step">✕</button></li>').join("");
    $$("#eSubs .x-sub").forEach((li) => li.classList.toggle("is-done", draft.subs[+li.dataset.i].done));
  }
  function openTaskSheet(t) {
    editingTask = t;
    draft = { subs: t.subs.map((s) => ({ id: s.id, t: s.t, done: s.done })) };
    $("eTitle").value = t.title; $("eDue").value = t.due || ""; $("eTime").value = t.time || "";
    $("eRec").value = t.rec || ""; $("eNotes").value = t.notes || ""; $("eFocus").checked = !!t.focus; $("ePin").checked = !!t.pinned; $("eSubIn").value = "";
    ePriVal = t.pri; pressPri($("ePri"), ePriVal);
    fillTagSelect($("eTag"), t.tag);
    fillProjSelect($("eProj"), t.project); fillGoalSelect($("eGoal"), t.goal);
    $("eLead").value = String(t.lead || 0);
    renderSubs(); syncCalLinks();
    openOverlay($("taskSheet"), null);
  }
  // Options: open projects / active goals, plus whatever this item already points at.
  function fillProjSelect(sel, value) {
    const list = state.projects.filter((p) => p.status !== "done" || p.id === value);
    sel.innerHTML = '<option value="">None</option>' + list.map((p) => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("");
    sel.value = findProject(value) ? value : "";
  }
  function fillGoalSelect(sel, value, none) {
    const list = state.goals.filter((g) => g.status === "active" || g.id === value);
    sel.innerHTML = '<option value="">' + (none || "None") + "</option>" + list.map((g) => '<option value="' + esc(g.id) + '">' + esc(g.title) + "</option>").join("");
    sel.value = findGoal(value) ? value : "";
  }
  // The task as currently typed in the editor (calendar export uses unsaved edits too).
  function editorSnapshot() {
    const t = editingTask || {};
    const time = TIME_RE.test($("eTime").value) ? $("eTime").value : "";
    return { id: t.id || uid(), title: $("eTitle").value.trim() || t.title || "Task", due: $("eDue").value || (time ? todayIso() : ""), time, notes: $("eNotes").value, subs: draft ? draft.subs : [], rec: $("eRec").value, lead: +$("eLead").value || 0 };
  }
  function syncCalLinks() {
    const s = editorSnapshot(), on = !!(s.due && s.time);
    $("eRemind").hidden = !on; $("eTimeHint").hidden = on;
    $("eGcal").href = on ? gcalUrl(s) : "#";
  }
  ["eTitle", "eDue", "eTime", "eNotes", "eRec", "eLead"].forEach((id) => { $(id).addEventListener("input", syncCalLinks); $(id).addEventListener("change", syncCalLinks); });
  $("eIcs").onclick = () => { const s = editorSnapshot(); if (s.due && s.time) { downloadIcs(s); toast("Calendar file downloaded. Open it to add the event."); } };
  $("eGcal").addEventListener("click", (e) => { syncCalLinks(); if ($("eGcal").getAttribute("href") === "#") e.preventDefault(); });
  $("ePri").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; ePriVal = b.dataset.p; pressPri($("ePri"), ePriVal); };
  function addSub() {
    const v = $("eSubIn").value.trim(); if (!v) return;
    stepsFromPaste(v).forEach((x) => draft.subs.push({ id: uid(), t: x, done: false })); $("eSubIn").value = ""; renderSubs(); $("eSubIn").focus();
  }
  $("eSubIn").addEventListener("paste", (e) => {
    const txt = (e.clipboardData || window.clipboardData || { getData: () => "" }).getData("text");
    const parts = stepsFromPaste(txt); if (parts.length < 2 || !draft) return;
    e.preventDefault(); parts.forEach((x) => draft.subs.push({ id: uid(), t: x, done: false })); renderSubs();
  });
  $("eSubAdd").onclick = addSub;
  $("eSubIn").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addSub(); } };
  $("eSubs").onclick = (e) => {
    const li = e.target.closest(".x-sub"); if (!li) return; const i = +li.dataset.i;
    if (e.target.closest(".x-check")) { draft.subs[i].done = !draft.subs[i].done; vibrate(6); renderSubs(); }
    else if (e.target.closest(".x-rm")) { draft.subs.splice(i, 1); renderSubs(); }
  };
  $("eSubs").oninput = (e) => { const li = e.target.closest(".x-sub"); if (li) draft.subs[+li.dataset.i].t = e.target.value; };
  function saveTaskSheet() {
    const t = editingTask; if (!t) return;
    const title = $("eTitle").value.trim();
    if (!title) { $("eTitle").focus(); toast("A task needs a title"); return; }
    let due = $("eDue").value; const time = $("eTime").value, rec = $("eRec").value;
    if ((time || rec) && !due) due = todayIso(); // a time or repeat with no date means today
    const newTag = mapCat($("eTag").value);
    if (t.done && t.doneAt && newTag !== t.tag) { const day = iso(new Date(t.doneAt)); logAdd(day, t.tag, -1); logAdd(day, newTag, 1); }
    const dueChanged = due !== t.due;
    t.title = title.slice(0, 500); t.pri = normPri(ePriVal); t.due = due; t.time = TIME_RE.test(time) ? time : ""; t.tag = newTag; t.mod = nowMs();
    if (t.due || t.project || t.goal) delete t.inbox;
    if (rec !== t.rec) { t.rec = REC.indexOf(rec) > -1 ? rec : ""; if (t.rec === "monthly") t.recDay = +due.slice(8); else delete t.recDay; if (t.rec && !t.series) t.series = t.id; }
    if (t.rec === "weekly" && (dueChanged || t.recWd == null) && due) t.recWd = fromIso(due).getDay();
    if (t.rec !== "weekly") delete t.recWd;
    t.notes = $("eNotes").value.slice(0, 5000);
    t.project = findProject($("eProj").value) ? $("eProj").value : "";
    t.goal = findGoal($("eGoal").value) ? $("eGoal").value : "";
    t.lead = LEADS.indexOf(+$("eLead").value) > -1 ? +$("eLead").value : 0;
    t.subs = draft.subs.map((s) => ({ id: s.id || uid(), t: String(s.t).trim().slice(0, 300), done: !!s.done })).filter((s) => s.t);
    if ($("ePin").checked) t.pinned = true; else delete t.pinned;
    const wantFocus = $("eFocus").checked;
    if (wantFocus && !t.focus && !t.done && openFocus().length >= 3) toast("Top 3 is full, so it isn't starred.");
    else t.focus = wantFocus && !t.done;
    primeReminder(t);
    // v6 (optional, Settings → Tasks): ticking the last step completes the task; unticking a step reopens it.
    const allSteps = t.subs.length && t.subs.every((x) => x.done);
    let autoDone = false;
    if (settings.autoParent && t.subs.length) {
      if (allSteps && !t.done) autoDone = true;
      else if (!allSteps && t.done) { setDone(t, false); toast("Step reopened, so the task is open again"); }
    }
    save(); editingTask = null; closeOverlay($("taskSheet"), false);
    if (autoDone) { completeTask(t, null); return; }
    renderAll();
    if (!$("toast").classList.contains("is-on")) toast("Task updated");
    checkReminders();
    const won = checkGoalsAchieved(); if (won.length) celebrateGoal(won[0]);
  }
  closers.taskSheet = (fromPop) => { editingTask = null; closeOverlay($("taskSheet"), fromPop); };
  $("eSave").onclick = saveTaskSheet;
  $("eTitle").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); saveTaskSheet(); } };
  $("eCancel").onclick = () => closers.taskSheet(false);
  $("eDel").onclick = () => { const t = editingTask; closers.taskSheet(false); if (t) deleteTask(t, null); };
  $("eArch").onclick = () => { const t = editingTask; closers.taskSheet(false); if (t) archiveTask(t); };
  $("eTime").addEventListener("change", function () { if (this.value) askNotifPermission(); });

  /* ================= Notes ================= */
  const CL = /^(\s*)- \[( |x|X)\](?: (.*))?$/;
  function noteBodyHTML(n) {
    const lines = n.body.split("\n"), out = [], max = 9;
    let i = 0;
    for (; i < lines.length && out.length < max; i++) {
      const m = lines[i].match(CL);
      if (m) {
        const on = m[2] !== " ";
        out.push('<button type="button" class="x-cl" role="checkbox" aria-checked="' + on + '" data-line="' + i + '"><i><svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3 6-7"/></svg></i><span>' + esc(m[3] || "") + "</span></button>");
      } else {
        if (!lines[i].trim() && (out.length === 0 || i === lines.length - 1)) continue;
        out.push('<div class="x-ln">' + esc(lines[i]) + "</div>");
      }
    }
    if (i < lines.length) out.push('<div class="x-ln x-more">…</div>');
    return out.join("");
  }
  // v7: the card is not a button any more (it held checklist buttons: nested controls). Its title is the open
  // button and stretches over the card; checklist rows and image thumbnails sit above it and stay separate targets.
  function noteCard(n) {
    const imgs = n.imgs || [], ttl = n.title || (n.body.trim() ? n.body.trim().split("\n")[0].replace(/^\s*- \[[ xX]\]\s*/, "").slice(0, 60) : imgs.length ? "Image note" : "Untitled");
    return '<div class="x-note' + (isNew(n.id) ? " is-new" : "") + (n.pinned ? " is-pinned" : "") + '" data-id="' + esc(n.id) + '" style="background:var(--x-' + n.color + ')">' +
      '<b><button type="button" class="x-note__open">' + esc(ttl) + "</button>" + (n.pinned ? '<span class="x-note__pin" title="Pinned">📌<span class="sr">Pinned</span></span>' : "") + "</b>" +
      (n.label ? '<span class="x-nlabel">' + esc(n.label) + "</span>" : "") +
      (imgs.length ? '<div class="x-nimgs">' + imgs.slice(0, 3).map((x, i) => '<button type="button" class="x-nimg" data-view="' + i + '" aria-label="View image ' + (i + 1) + " of " + imgs.length + '"><img data-img="' + esc(x.id) + '" alt="" width="64" height="64" loading="lazy" />' + (i === 2 && imgs.length > 3 ? '<span class="x-nimg__more">+' + (imgs.length - 3) + "</span>" : "") + "</button>").join("") + "</div>" : "") +
      '<div class="x-note__body">' + noteBodyHTML(n) + "</div><small>" + esc(fmtDue(iso(new Date(n.updated)), todayIso())) + "</small></div>";
  }
  function renderNotes() {
    dirty.notes = false;
    // v7: the notes filter uses the same search engine as everything else (synonyms, typos, prefixes).
    const q = $("search").value.trim();
    const hit = q ? new Set(searchRun(q, { types: ["note"], limit: 1e6 }).map((r) => r.id)) : null;
    const list = state.notes.filter((n) => !hit || hit.has(n.id)).sort((a, b) => b.updated - a.updated);
    const pinned = list.filter((n) => n.pinned), others = list.filter((n) => !n.pinned);
    let html = "";
    if (pinned.length) html += '<section class="x-sec" style="margin-top:6px"><h2 class="x-sec__h"><b>📌 Pinned</b><span class="n">' + pinned.length + '</span></h2><div class="x-grid">' + pinned.map(noteCard).join("") + "</div></section>";
    if (others.length) html += '<section class="x-sec"' + (pinned.length ? "" : ' style="margin-top:6px"') + ">" + (pinned.length ? '<h2 class="x-sec__h"><b>Others</b><span class="n">' + others.length + "</span></h2>" : "") + '<div class="x-grid">' + others.map(noteCard).join("") + "</div></section>";
    if (!list.length) html = '<ul class="x-list">' + (q ? emptyHTML("No notes match", "Try another word.") : emptyHTML("No notes yet", "Tap + to jot an idea, a checklist or today's reflection.", "📝")) + "</ul>";
    $("notesWrap").innerHTML = html;
    hydrateImgs($("notesWrap"));
    $("notesCount").textContent = state.notes.length ? state.notes.length + (state.notes.length === 1 ? " note" : " notes") : "";
  }
  const findNote = (id) => state.notes.find((n) => n.id === id);
  function toggleLine(n, i) {
    const lines = n.body.split("\n"), m = lines[i] && lines[i].match(CL);
    if (!m) return;
    lines[i] = m[1] + "- [" + (m[2] === " " ? "x" : " ") + "]" + (m[3] != null ? " " + m[3] : "");
    n.body = lines.join("\n"); save();
  }
  let notesQT = 0;
  $("search").oninput = () => { clearTimeout(notesQT); notesQT = setTimeout(renderNotes, 80); };
  $("notesWrap").onclick = (e) => {
    const card = e.target.closest(".x-note"); if (!card) return;
    const n = findNote(card.dataset.id); if (!n) return;
    const cb = e.target.closest(".x-cl");
    if (cb) { toggleLine(n, +cb.dataset.line); cb.setAttribute("aria-checked", cb.getAttribute("aria-checked") !== "true"); vibrate(6); return; }
    const im = e.target.closest("[data-view]"); if (im) { openViewer(n, +im.dataset.view); return; }
    openEditor(n);
  };

  // Editor
  let editing = null, createdThisSession = false, edColor = "yellow", edPinned = false, commitT, edTpl = null, edInit = null;
  $("edColors").innerHTML = COLORS.map((c) => '<button type="button" data-c="' + c + '" aria-label="' + c + '" style="background:var(--x-' + c + ')"></button>').join("");
  $("edShare").hidden = !navigator.share;
  function paintEditor() {
    $("editor").style.background = "var(--x-" + edColor + ")";
    $$("#edColors button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.c === edColor));
    $("edPin").setAttribute("aria-pressed", edPinned);
    $("edPin").setAttribute("aria-label", edPinned ? "Unpin note" : "Pin note");
  }
  const wordCount = (s) => s.replace(/- \[[ xX]\]/g, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  function edStatus(saving) {
    const w = wordCount($("edTitle").value + " " + $("edBody").value);
    $("edStatus").textContent = (saving ? "Saving…" : editing ? "Saved ✓" : "Not saved yet") + " · " + w + (w === 1 ? " word" : " words");
  }
  function openEditor(n, tpl, typed) {
    editing = n; createdThisSession = false; edTpl = tpl || null;
    const D = new Date().toLocaleDateString(DLOC(), { day: "numeric", month: "short" });
    $("edTitle").value = n ? n.title : tpl ? tpl.title(D) : "";
    $("edLabel").value = n ? n.label || "" : tpl && tpl.label ? tpl.label : "";
    $("edBody").value = n ? n.body : (tpl ? tpl.body : "") + (typed ? (tpl && tpl.body ? "\n" : "") + typed : "");
    edColor = n ? n.color : tpl ? tpl.color : COLORS[state.notes.length % COLORS.length]; edPinned = n ? n.pinned : false;
    edInit = { title: $("edTitle").value, label: $("edLabel").value, body: $("edBody").value };
    paintEditor(); edImgsPaint();
    openOverlay($("editor"), null);
    if (!n) {
      // A template alone isn't a note: it's saved once the user writes something (or brought typed text).
      if (typed) commitEditor(true);
      const ta = $("edBody");
      if (tpl && tpl.body) {
        let p = tpl.id === "check" ? ta.value.length : ta.value.indexOf("\n") + 1;
        if (ta.value.slice(p, p + 3) === "1. ") p += 3;
        ta.focus(); try { ta.setSelectionRange(p, p); } catch (e) {}
      } else $("edTitle").focus();
    }
    edStatus(false);
  }
  // Commit editor contents to state + storage (runs while typing and on close).
  function commitEditor(force) {
    const title = $("edTitle").value.trim(), label = cleanLabel($("edLabel").value), body = $("edBody").value;
    if (!editing) {
      if (!title && !body.trim() && !label) return;
      const untouched = edInit && $("edTitle").value === edInit.title && $("edLabel").value === edInit.label && body === edInit.body;
      if (untouched && !force) return;
      editing = { id: uid(), title, label, body, color: edColor, pinned: edPinned, updated: Date.now() };
      state.notes.push(editing); createdThisSession = true; save(); return;
    }
    if (editing.title !== title || (editing.label || "") !== label || editing.body !== body || editing.color !== edColor || editing.pinned !== edPinned) {
      editing.title = title; editing.label = label; editing.body = body; editing.color = edColor; editing.pinned = edPinned; editing.updated = Date.now();
      save();
    }
  }
  function queueCommit() { edStatus(true); clearTimeout(commitT); commitT = setTimeout(() => { commitEditor(); edStatus(false); }, 300); }
  $("edTitle").oninput = queueCommit;
  $("edLabel").oninput = queueCommit;
  $("edBody").oninput = queueCommit;
  function closeEditor(fromPop) {
    clearTimeout(commitT); commitEditor();
    if (editing) {
      editing.body = editing.body.replace(/(\n[ \t]*- \[[ xX]\][ \t]*)+\s*$/, "").replace(/\s+$/, "");
      if (createdThisSession && !editing.title && !editing.label && !editing.body.trim() && !(editing.imgs && editing.imgs.length)) state.notes = state.notes.filter((n) => n !== editing);
      else if (createdThisSession) toast("Note saved");
      save();
    }
    editing = null; createdThisSession = false; edTpl = null; renderNotes();
    closeOverlay($("editor"), !!fromPop);
  }
  closers.editor = closeEditor;
  $("edBack").onclick = () => closeEditor(false);
  $("edColors").onclick = (e) => { const b = e.target.closest("button"); if (b) { edColor = b.dataset.c; paintEditor(); commitEditor(); edStatus(false); } };
  $("edPin").onclick = () => { edPinned = !edPinned; paintEditor(); commitEditor(); edStatus(false); };
  $("edShare").onclick = () => {
    const title = $("edTitle").value.trim(), body = $("edBody").value;
    try { navigator.share({ title: title || "Note", text: (title ? title + "\n\n" : "") + body }).catch(() => {}); } catch (e) {}
  };
  // v7: Delete moves the note (and its images) to the Trash; Archive hides it. Both have Undo.
  function noteToBin(where) {
    clearTimeout(commitT); commitEditor();
    const n = editing, idx = n ? state.notes.indexOf(n) : -1;
    editing = null; createdThisSession = false; edTpl = null; $("edTitle").value = ""; $("edLabel").value = ""; $("edBody").value = "";
    closeOverlay($("editor"), false);
    if (idx < 0) { renderNotes(); return; }
    const undo = toBin("note", n, where); renderNotes();
    toast(where === "trash" ? "Moved to Trash" : "Note archived", "Undo", () => { if (undo()) { renderNotes(); toast("Note restored"); } }, 5000);
  }
  $("edDel").onclick = () => noteToBin("trash");
  $("edArch").onclick = () => noteToBin("archive");
  function lineBounds(ta) {
    const v = ta.value, s = ta.selectionStart;
    const a = v.lastIndexOf("\n", s - 1) + 1; let b = v.indexOf("\n", s); if (b < 0) b = v.length;
    return [a, b];
  }
  $("edList").onclick = () => {
    const ta = $("edBody"), lb = lineBounds(ta), line = ta.value.slice(lb[0], lb[1]), m = line.match(CL);
    const next = m ? m[1] + (m[3] || "") : "- [ ] " + line;
    ta.setRangeText(next, lb[0], lb[1], "end"); ta.focus(); queueCommit();
  };
  $("edBody").onkeydown = function (e) {
    if (e.key !== "Enter" || e.isComposing || e.shiftKey) return;
    const ta = this; if (ta.selectionStart !== ta.selectionEnd) return;
    const lb = lineBounds(ta), m = ta.value.slice(lb[0], ta.selectionStart).match(/^(\s*)- \[( |x|X)\](?: (.*))?$/);
    if (!m) return;
    e.preventDefault();
    if (!(m[3] || "").trim()) ta.setRangeText(m[1], lb[0], ta.selectionStart, "end"); // empty item ends the list
    else ta.setRangeText("\n" + m[1] + "- [ ] ", ta.selectionStart, ta.selectionStart, "end");
    queueCommit();
  };

  /* ================= Calendar export (reminders that work while BirdsVee is closed) ================= */
  // BirdsVee's dates/times are Dhaka wall-clock times; convert to UTC explicitly (independent of the device zone).
  function dhakaToUtc(due, time) {
    const a = due.split("-").map(Number), b = time.split(":").map(Number);
    return new Date(Date.UTC(a[0], a[1] - 1, a[2], b[0], b[1]) - APP_TZ_OFFSET * 60000);
  }
  const utcStamp = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); // 20261011T110000Z
  const RRULE = { daily: "FREQ=DAILY", weekly: "FREQ=WEEKLY", monthly: "FREQ=MONTHLY" };
  function calDetails(t) {
    const parts = [];
    if (t.notes && t.notes.trim()) parts.push(t.notes.trim());
    if (t.subs && t.subs.length) parts.push("Steps:\n" + t.subs.map((s) => (s.done ? "✓ " : "• ") + s.t).join("\n"));
    parts.push("From BirdsVee");
    return parts.join("\n\n");
  }
  function gcalUrl(t) {
    const s = dhakaToUtc(t.due, t.time), e = new Date(s.getTime() + EVENT_MIN * 60000);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(t.title) +
      "&dates=" + utcStamp(s) + "/" + utcStamp(e) + "&details=" + encodeURIComponent(calDetails(t)) + "&ctz=" + APP_TZ +
      (RRULE[t.rec] ? "&recur=" + encodeURIComponent("RRULE:" + RRULE[t.rec]) : "");
  }
  const icsText = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  // RFC 5545: lines longer than 75 octets are folded (CRLF + space), counting UTF-8 bytes.
  function icsFold(line) {
    let out = "", n = 0;
    for (const ch of line) {
      const b = unescape(encodeURIComponent(ch)).length;
      if (n + b > 75) { out += "\r\n "; n = 1; }
      out += ch; n += b;
    }
    return out;
  }
  function icsFor(t, now) {
    const s = dhakaToUtc(t.due, t.time), e = new Date(s.getTime() + EVENT_MIN * 60000), alarm = t.lead > 0 ? t.lead : 10;
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BirdsVee//Tasks//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:" + t.id + "-" + t.due + "@fikro", "DTSTAMP:" + utcStamp(now || new Date()), "DTSTART:" + utcStamp(s), "DTEND:" + utcStamp(e),
      "SUMMARY:" + icsText(t.title), "DESCRIPTION:" + icsText(calDetails(t))];
    if (RRULE[t.rec]) L.push("RRULE:" + RRULE[t.rec]);
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(t.title), "TRIGGER:-PT" + alarm + "M", "END:VALARM", "END:VEVENT", "END:VCALENDAR");
    return L.map(icsFold).join("\r\n") + "\r\n";
  }
  function downloadIcs(t) {
    const blob = new Blob([icsFor(t)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "birdsvee-" + (t.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "task") + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ================= Reminders (only while BirdsVee is open; no background push) ================= */
  const openedAt = Date.now() - 60000; // only times that arrive while BirdsVee is open fire
  const remKey = (t) => t.due + "T" + t.time;
  let notifAsked = false;
  function askNotifPermission(force) {
    if (!("Notification" in window) || Notification.permission !== "default" || (notifAsked && !force)) return;
    notifAsked = true;
    try { const r = Notification.requestPermission(); if (r && r.then) r.then(renderNotifState, () => {}); } catch (e) {}
  }
  function systemNotify(t, when) {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    const title = "BirdsVee: " + t.title, opts = { body: (when && when !== "now" ? "Starts " + when + " · " : "Due ") + fmtWhen(t, todayIso()), tag: "fikro-" + t.id, icon: "icons/icon-192-bv.png", badge: "icons/favicon-32-bv.png" };
    const direct = () => { try { new Notification(title, opts); } catch (e) {} };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then((reg) => { if (reg && reg.showNotification) reg.showNotification(title, opts).catch(direct); else direct(); }, direct);
      } else direct();
    } catch (e) { direct(); }
    return true;
  }
  // When the in-app alert is due: the task time minus its lead (at the time / 5 / 15 / 30 / 60 min before).
  const alarmTs = (t) => dueTs(t) - (t.lead || 0) * 60000;
  function remindText(t, now) {
    const mins = Math.round((dueTs(t) - now) / 60000);
    return mins >= 1 ? "in " + (mins >= 60 && mins % 60 === 0 ? mins / 60 + " h" : mins + " min") : "now";
  }
  function checkReminders() {
    const billsDue = checkBillReminders();
    if (billsDue.length && !(tab === "today" && !$("billLine").hidden && !document.hidden)) { vibrate([20, 80, 20]); toast(billsDue.length === 1 ? "💳 " + billsDue[0].name + " " + fmtMoney(billsDue[0].amount, billsDue[0].cur) + " due " + dueWord(billsDue[0].due, todayIso()) : "💳 " + billsDue.length + " payments due soon", "Open", () => showTab("reminders"), 6000); renderAll(); }
    const now = Date.now(), fired = [];
    state.tasks.forEach((t) => {
      if (t.done || !t.time || t.reminded === remKey(t)) return;
      const at = alarmTs(t);
      // Fire once the alert time arrives, if it arrived while BirdsVee was open or the task itself is still ahead.
      if (!(at <= now && (at > openedAt || dueTs(t) > now))) return;
      t.reminded = remKey(t); fired.push(t);
    });
    if (!fired.length) return;
    save();
    fired.forEach((t) => systemNotify(t, remindText(t, now)));
    vibrate([20, 80, 20]);
    const w = remindText(fired[0], now);
    toast(fired.length === 1 ? (w === "now" ? "⏰ Due now: " : "⏰ Due " + w + ": ") + fired[0].title : "⏰ " + fired.length + " tasks due soon", null, null, 6000);
    renderAll();
  }
  // A time already in the past (over a minute ago) is shown as overdue, not announced.
  function primeReminder(t) {
    if (!t.time) { delete t.reminded; return; }
    if (t.reminded !== remKey(t)) { if (dueTs(t) < Date.now() - 60000) t.reminded = remKey(t); else delete t.reminded; }
  }
  function renderNotifState() {
    const has = "Notification" in window, p = has ? Notification.permission : "unsupported";
    $("sNotif").hidden = p !== "default";
    $("sNotifTxt").textContent = p === "granted" ? "✓ On while BirdsVee is open." : p === "denied" ? "Blocked. Allow notifications for this site in browser settings." : p === "unsupported" ? "Not supported here. You'll still see in-app alerts." : "Get an alert when a timed task is due.";
  }
  $("sNotif").onclick = () => askNotifPermission(true);

  /* ================= v5 Plan: goals, projects, Day / Week / Month / Year planner ================= */
  const fmtD = (s, o) => fromIso(s).toLocaleDateString(DLOC(), o);
  const pctStr = (p) => Math.round(Math.max(0, Math.min(1, p)) * 100) + "%";
  const numFmt = (n) => (Math.round(n * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
  // Tasks behind a goal: linked directly, or through a project linked to it.
  function goalTasks(g) {
    const pids = new Set(state.projects.filter((p) => p.goal === g.id).map((p) => p.id));
    return state.tasks.filter((t) => t.goal === g.id || (t.project && pids.has(t.project)));
  }
  function goalProgress(g) {
    if (g.measure === "count" && g.target > 0) {
      return { done: g.current, total: g.target, pct: Math.min(1, g.current / g.target), label: numFmt(g.current) + " / " + numFmt(g.target) + (g.unit ? " " + g.unit : "") };
    }
    const u = unitCount(goalTasks(g)), d = u.done, n = u.total;
    return { done: d, total: n, habits: u.habits, pct: n ? d / n : g.status === "achieved" ? 1 : 0, label: n ? d + " / " + n + " tasks" + (u.habits ? " · " + u.habits + (u.habits === 1 ? " habit" : " habits") : "") : g.status === "achieved" ? "Achieved" : "No linked tasks yet" };
  }
  const projTasks = (p) => state.tasks.filter((t) => t.project === p.id);
  // v6 fix: a repeating task spawns a new instance on every completion. Counting instances inflated totals
  // (a daily habit linked to a goal added one open task per day). Each one-off task counts once; each repeat
  // series counts once and is "done" only when it has no open instance left (the repeat was stopped).
  function unitCount(ts) {
    const ser = new Map(); let total = 0, done = 0, habits = 0;
    ts.forEach((t) => {
      if (t.rec || t.series) { const k = t.series || t.id, o = ser.get(k) || { open: false }; if (!t.done) o.open = true; ser.set(k, o); }
      else { total++; if (t.done) done++; }
    });
    ser.forEach((o) => { total++; habits++; if (!o.open) done++; });
    return { total, done, habits };
  }
  function projProgress(p) {
    const u = unitCount(projTasks(p)), td = u.done, md = p.ms.filter((m) => m.done).length;
    const total = u.total + p.ms.length, done = td + md;
    return { done, total, pct: total ? done / total : p.status === "done" ? 1 : 0, tasks: u.total, tasksDone: td, ms: p.ms.length, msDone: md };
  }
  // Active goals that reached their target become achieved (with a celebration). Returns the ones that flipped.
  function checkGoalsAchieved() {
    const won = [];
    state.goals.forEach((g) => {
      if (g.status !== "active") return;
      const p = goalProgress(g);
      if (p.total > 0 && p.done >= p.total) { g.status = "achieved"; g.achievedAt = Date.now(); won.push(g); }
    });
    if (won.length) save();
    return won;
  }
  function celebrateGoal(g, undo) {
    confetti(80); vibrate([12, 60, 24, 60, 40]);
    toast("🏆 Goal achieved: " + g.title, undo ? "Undo" : null, undo || null, 6000);
    renderAll();
  }
  const hzOrder = (g) => HORIZONS.indexOf(g.horizon);
  function sortGoals(list) { return list.sort((a, b) => hzOrder(a) - hzOrder(b) || (a.due || "9").localeCompare(b.due || "9") || a.created - b.created); }
  // "This month" when the goal's period is the current one, else the period itself ("Nov 2026", "Q1 2027", "W02 2027", "2027").
  function hzLabel(g) {
    const T = todayIso();
    if (g.hKey === hKeyOf(g.horizon, T)) return HZ_LABEL[g.horizon];
    if (g.horizon === "month") return fromIso(g.hKey + "-01").toLocaleDateString(DLOC(), { month: "short", year: "numeric" });
    if (g.horizon === "quarter") return g.hKey.slice(5) + " " + g.hKey.slice(0, 4);
    if (g.horizon === "week") return g.hKey.slice(5) + " " + g.hKey.slice(0, 4);
    return g.hKey;
  }
  function goalMini(g, act) {
    const p = goalProgress(g);
    return '<button type="button" class="x-gmini ' + catCls(g.cat) + (g.status === "achieved" ? " is-achieved" : "") + '" data-act="' + (act || "opengoal") + '" data-id="' + esc(g.id) + '">' +
      "<b>" + (g.status === "achieved" ? "🏆 " : "") + esc(g.title) + "</b><span>" + esc(p.label) + "</span>" +
      '<div class="x-pbar" role="progressbar" aria-label="' + esc(g.title) + ' progress" aria-valuenow="' + Math.round(p.pct * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="--p:' + pctStr(p.pct) + '"></i></div></button>';
  }
  function badge(txt, mod) { return '<span class="x-badge' + (mod ? " x-badge--" + mod : "") + '">' + esc(txt) + "</span>"; }

  /* ---- Plan state (period plans autosave per key) ---- */
  const planOf = (k) => state.plans[k] || {};
  let planSaveT = 0, planDirty = false, planDate = todayIso(), goalFilter = "active", projFilter = "open";
  function planField(k, f, v, i) {
    const p = Object.assign({}, state.plans[k]);
    if (i != null) {
      const arr = Array.isArray(p[f]) ? p[f].slice() : [];
      while (arr.length < 3) arr.push({ t: "" });
      const cur = Object.assign({ t: "" }, arr[i], typeof v === "object" ? v : { t: v });
      Object.keys(cur).forEach((x) => { if (cur[x] === undefined || (x !== "t" && cur[x] === "")) delete cur[x]; });
      arr[i] = cur; p[f] = arr;
    } else if (v === "" || v === 0 || v == null) delete p[f];
    else p[f] = v;
    const n = normPlan(p);
    if (Object.keys(n).length) state.plans[k] = n; else delete state.plans[k];
  }
  function queuePlanSave() {
    clearTimeout(planSaveT);
    const el = $("planSaved"); if (el) el.textContent = "Saving…";
    planSaveT = setTimeout(() => { planSaveT = 0; save(); const e = $("planSaved"); if (e) e.textContent = "Saved ✓"; renderPlanStrip(); }, 400);
  }
  function pText(k, f, label, ph, multi, i) {
    const p = planOf(k), v = i != null ? ((p[f] || [])[i] || {}).t || "" : p[f] || "";
    const attrs = ' class="x-input js-pf" data-pk="' + k + '" data-f="' + f + '"' + (i != null ? ' data-i="' + i + '"' : "") + ' placeholder="' + esc(ph) + '" aria-label="' + esc(label) + '"';
    return '<label class="x-field"><span>' + esc(label) + "</span>" + (multi ? "<textarea" + attrs + ">" + esc(v) + "</textarea>" : '<input type="text" autocomplete="off" maxlength="300"' + attrs + ' value="' + esc(v) + '" />') + "</label>";
  }
  function reviewCard(k, title, prompts) {
    return '<section class="x-sec"><h2 class="x-sec__h"><b>' + esc(title) + '</b></h2><div class="x-card">' + prompts.map((x) => pText(k, x[0], x[1], x[2], true)).join("") + "</div></section>";
  }

  /* ---- Planner views ---- */
  function navLabel(v, D) {
    if (v === "day") return fmtD(D, { weekday: "long", day: "numeric", month: "short", year: D.slice(0, 4) === todayIso().slice(0, 4) ? undefined : "numeric" });
    if (v === "week") { const ws = weekStartIso(D), we = addDays(ws, 6); return fmtD(ws, { day: "numeric", month: "short" }) + " – " + fmtD(we, { day: "numeric", month: "short" }) + " · " + weekKey(D).slice(5); }
    if (v === "month") return fmtD(D, { month: "long", year: "numeric" });
    return D.slice(0, 4);
  }
  const JUMP = { day: "Today", week: "This week", month: "This month", year: "This year" };
  function plannerHTML() {
    const v = settings.planView, D = planDate, T = todayIso();
    const isNow = periodKey(v, D) === periodKey(v, T);
    let h = '<div class="x-seg x-seg--sm x-pview" id="pvSeg" role="group" aria-label="Planner view">' + ["day", "week", "month", "year"].map((x) => '<button type="button" data-act="pview" data-v="' + x + '" aria-pressed="' + (x === v) + '">' + x[0].toUpperCase() + x.slice(1) + "</button>").join("") + "</div>";
    h += '<div class="x-pnav"><button class="x-icon" type="button" data-act="pnav" data-n="-1" aria-label="Previous ' + v + '"><svg class="i" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg></button><div class="x-pnav__l"><b id="pLabel">' + esc(navLabel(v, D)) + '</b><span class="x-psaved" id="planSaved" role="status"></span></div><button class="x-icon" type="button" data-act="pnav" data-n="1" aria-label="Next ' + v + '"><svg class="i" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg></button></div>';
    if (!isNow) h += '<div class="x-pjump"><button class="x-link" type="button" data-act="pnav" data-n="0">↺ ' + JUMP[v] + "</button></div>";
    return h + (v === "week" ? weekHTML(D) : v === "month" ? monthHTML(D) : v === "year" ? yearHTML(D) : dayHTML(D));
  }
  function dayHTML(D) {
    const k = D, p = planOf(k), T = todayIso(), top = p.top || [];
    const pickable = state.tasks.filter((t) => !t.done && (!t.due || t.due <= D)).sort((a, b) => (b.focus - a.focus) || rank[a.pri] - rank[b.pri] || a.order - b.order).slice(0, 40);
    let rows = "";
    for (let i = 0; i < 3; i++) {
      const it = top[i] || {}, t = it.task ? findTask(it.task) : null;
      if (t) {
        rows += '<div class="x-prio ' + catCls(t.tag) + (t.done ? " is-done" : "") + '"><span class="x-prio__n">' + (i + 1) + '</span><button class="x-check" type="button" data-act="topdone" data-i="' + i + '" aria-label="' + (t.done ? "Mark not done: " : "Complete: ") + esc(t.title) + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button>' +
          '<span class="x-prio__t">' + esc(t.title) + "<small>Task" + (t.due ? " · " + esc(fmtWhen(t, T)) : "") + "</small></span>" +
          '<button class="x-rm" type="button" data-act="topclear" data-i="' + i + '" aria-label="Clear priority ' + (i + 1) + '">✕</button></div>';
      } else {
        rows += '<div class="x-prio' + (it.done ? " is-done" : "") + '"><span class="x-prio__n">' + (i + 1) + '</span><button class="x-check" type="button" data-act="toptick" data-i="' + i + '" aria-label="Mark priority ' + (i + 1) + ' done"' + (it.t ? "" : " disabled") + '><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button>' +
          '<input type="text" class="js-pf" data-pk="' + k + '" data-f="top" data-i="' + i + '" value="' + esc(it.t || "") + '" placeholder="Priority ' + (i + 1) + '" aria-label="Priority ' + (i + 1) + '" maxlength="300" autocomplete="off" />' +
          '<select class="x-pick" data-act="toppick" data-i="' + i + '" aria-label="Pick a task for priority ' + (i + 1) + '"><option value="">Pick a task…</option>' + pickable.map((x) => '<option value="' + esc(x.id) + '">' + esc(x.title.slice(0, 60)) + "</option>").join("") + "</select></div>";
      }
    }
    const timed = state.tasks.filter((t) => t.due === D && t.time).sort((a, b) => a.time.localeCompare(b.time));
    const untimed = state.tasks.filter((t) => t.due === D && !t.time && !t.done).length;
    const nowHM = pad(new Date().getHours()) + ":" + pad(new Date().getMinutes());
    let nextMarked = false;
    const sched = timed.map((t) => {
      const now = D === T && !t.done && !nextMarked && t.time >= nowHM; if (now) nextMarked = true;
      return '<li class="x-slot' + (t.done ? " is-done" : "") + (now ? " is-now" : "") + '"><time>' + fmtTime(t.time) + '</time><button type="button" class="' + catCls(t.tag) + '" data-act="opentask" data-id="' + esc(t.id) + '">' + esc(t.title) + (t.lead ? " · 🔔 " + t.lead + "m" : "") + "</button></li>";
    }).join("");
    const mood = p.mood || 0;
    return '<div class="x-card">' + pText(k, "intention", "Daily intention", "Today I will…") + "</div>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>Top 3 priorities</b><span class="n">' + top.filter((x) => x && (x.t || x.task)).length + '/3</span></h2><div class="x-card" style="padding:4px 10px">' + rows + "</div></section>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>Schedule</b><span class="n">' + timed.length + '</span></h2><div class="x-card">' +
      (timed.length ? '<ul class="x-sched">' + sched + "</ul>" : '<p class="x-hint" style="margin:0">No timed tasks. Give a task a time and it’s blocked in here.</p>') +
      (untimed ? '<p class="x-hint">+ ' + untimed + " untimed task" + (untimed > 1 ? "s" : "") + " due this day</p>" : "") + "</div></section>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>End-of-day reflection</b></h2><div class="x-card">' +
      pText(k, "wins", "Wins", "What went well today?", true) + pText(k, "lessons", "Lessons", "What did I learn?", true) + pText(k, "grat", "Gratitude", "Alhamdulillah for…", true) +
      '<div class="x-field"><span>Mood</span><div class="x-moods" role="group" aria-label="Mood">' + MOODS.map((m, i) => '<button type="button" data-act="mood" data-v="' + (i + 1) + '" aria-pressed="' + (mood === i + 1) + '" aria-label="Mood ' + (i + 1) + ' of 5">' + m + "</button>").join("") + "</div></div></div></section>";
  }
  function weekHTML(D) {
    const k = weekKey(D), p = planOf(k), ws = weekStartIso(D), T = todayIso(), outs = p.outcomes || [];
    const goals = state.goals.filter((g) => g.status === "active");
    let oc = "";
    for (let i = 0; i < 3; i++) {
      const o = outs[i] || {}, g = findGoal(o.goal);
      oc += '<div class="x-outc"><span class="x-prio__n">' + (i + 1) + '</span><input type="text" class="js-pf" data-pk="' + k + '" data-f="outcomes" data-i="' + i + '" value="' + esc(o.t || "") + '" placeholder="Outcome ' + (i + 1) + '" aria-label="Weekly outcome ' + (i + 1) + '" maxlength="300" autocomplete="off" />' +
        '<select class="x-input" data-act="outgoal" data-i="' + i + '" aria-label="Goal for outcome ' + (i + 1) + '"><option value="">🎯 Link a goal</option>' + goals.concat(g && goals.indexOf(g) < 0 ? [g] : []).map((x) => '<option value="' + esc(x.id) + '"' + (g === x ? " selected" : "") + ">🎯 " + esc(x.title.slice(0, 40)) + "</option>").join("") + "</select>" +
        (g ? '<div class="x-pbar ' + catCls(g.cat) + '"><i style="--p:' + pctStr(goalProgress(g).pct) + '"></i></div>' : "") + "</div>";
    }
    let strip = "";
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), due = state.tasks.filter((t) => t.due === d), open = due.filter((t) => !t.done).length, done = due.length - open;
      strip += '<button type="button" data-act="goday" data-d="' + d + '" class="' + (d === T ? "is-today" : "") + '" aria-label="' + esc(fmtD(d, { weekday: "long", day: "numeric", month: "short" })) + ": " + open + " open, " + done + ' done">' + fmtD(d, { weekday: "short" }) + "<b>" + +d.slice(8) + '</b><i class="' + (due.length ? "" : "z") + '">' + (due.length ? (done ? done + "/" : "") + due.length : "0") + "</i></button>";
    }
    return '<div class="x-card">' + pText(k, "focus", "Weekly focus / theme", "This week is about…") + "</div>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>3 outcomes</b></h2><div class="x-card" style="padding:4px 10px">' + oc + "</div></section>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>The week</b><span class="n">done/tasks</span></h2><div class="x-card"><div class="x-wstrip">' + strip + "</div></div></section>" +
      reviewCard(k, "Weekly review", [["well", "What went well?", "Wins, progress, good habits…"], ["improve", "What to improve?", "What got in the way?"], ["next", "Next week’s focus", "Next week I will…"]]);
  }
  function monthHTML(D) {
    const mk = monthKey(D), first = mk + "-01", y = +mk.slice(0, 4), m = +mk.slice(5) - 1, last = mk + "-" + pad(daysInMonth(y, m)), T = todayIso();
    const ws = curWeekStart(), start = weekStartIso(first, ws);
    let head = "", cells = "";
    for (let i = 0; i < 7; i++) head += "<span>" + fmtD(addDays(start, i), { weekday: "narrow" }) + "</span>";
    for (let d = start, n = 0; n < 42 && (d <= last || n % 7); d = addDays(d, 1), n++) {
      const tasks = state.tasks.filter((t) => t.due === d && !t.done), dls = state.projects.filter((p) => p.due === d && p.status !== "done"), gls = state.goals.filter((g) => g.due === d && g.status === "active");
      const dots = tasks.slice(0, 3).map((t) => '<i class="' + catCls(t.tag) + '"></i>').join("") + (dls.length ? '<i class="dl"></i>' : "") + (gls.length ? '<i class="gl"></i>' : "");
      const any = tasks.length + dls.length + gls.length;
      const lbl = fmtD(d, { day: "numeric", month: "short" }) + (tasks.length ? ", " + tasks.length + " task" + (tasks.length > 1 ? "s" : "") : "") + (dls.length ? ", " + dls.length + " deadline" + (dls.length > 1 ? "s" : "") : "") + (gls.length ? ", goal target" : "");
      cells += '<button type="button" data-act="goday" data-d="' + d + '" class="' + (d.slice(0, 7) !== mk ? "out " : "") + (d === T ? "is-today " : "") + (any ? "has" : "") + '" aria-label="' + esc(lbl) + '"><span>' + +d.slice(8) + '</span><span class="x-dots">' + dots + "</span></button>";
    }
    const mg = sortGoals(state.goals.filter((g) => g.horizon === "month" && g.hKey === mk));
    return '<div class="x-card"><div class="x-calh" aria-hidden="true">' + head + '</div><div class="x-cal">' + cells + "</div>" +
      '<div class="x-legend"><span><span class="x-dots"><i class="x-c--work"></i></span>Tasks due</span><span><span class="x-dots"><i class="dl"></i></span>Project deadline</span><span><span class="x-dots"><i class="gl"></i></span>Goal target</span></div></div>' +
      '<section class="x-sec"><h2 class="x-sec__h"><b>Monthly goals</b><button class="x-link" type="button" data-act="newgoal" data-h="month" data-due="' + last + '">+ Add</button></h2><div class="x-glist">' +
      (mg.length ? mg.map((g) => goalMini(g)).join("") : '<div class="x-empty">Nothing set for ' + esc(fmtD(first, { month: "long" })) + ". Add a goal with the “Month” horizon.</div>") + "</div></section>" +
      reviewCard(mk, "Monthly review", [["well", "What went well?", "Highlights of the month…"], ["improve", "What to improve?", "What will I change?"], ["next", "Next month’s focus", "Next month I will…"]]);
  }
  function yearHTML(D) {
    const Y = yearKey(D), T = todayIso();
    const yg = state.goals.filter((g) => g.horizon === "year" && g.hKey === Y);
    let byCat = "";
    CATS.forEach((c) => { const l = sortGoals(yg.filter((g) => g.cat === c)); if (l.length) byCat += '<p class="x-gcat ' + catCls(c) + '">' + c + "</p>" + l.map((g) => goalMini(g)).join(""); });
    const counts = {};
    Object.keys(state.log).forEach((d) => { if (d.slice(0, 4) === Y) counts[d.slice(0, 7)] = (counts[d.slice(0, 7)] || 0) + dayTotal(d); });
    let tiles = "";
    for (let i = 1; i <= 12; i++) {
      const mk = Y + "-" + pad(i), won = state.goals.filter((g) => g.achievedAt && iso(new Date(g.achievedAt)).slice(0, 7) === mk).length;
      tiles += '<button type="button" data-act="gomonth" data-d="' + mk + '-01" class="' + (mk === T.slice(0, 7) ? "is-now" : mk > T.slice(0, 7) ? "is-future" : "") + '" aria-label="' + esc(fmtD(mk + "-01", { month: "long" })) + ": " + (counts[mk] || 0) + " tasks done, " + won + ' goals achieved"><b>' + fmtD(mk + "-01", { month: "short" }) + "</b><span>✓ " + (counts[mk] || 0) + " done</span><span>" + (won ? "🏆 " + won + " goal" + (won > 1 ? "s" : "") : "&nbsp;") + "</span></button>";
    }
    return '<div class="x-card">' + pText(Y, "theme", "Word / theme for " + Y, "e.g. Ihsan, Discipline, Growth") + "</div>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>Yearly goals</b><button class="x-link" type="button" data-act="newgoal" data-h="year" data-due="' + Y + '-12-31">+ Add</button></h2><div class="x-glist">' +
      (byCat || '<div class="x-empty">No goals for ' + Y + " yet. Add one with the “Year” horizon.</div>") + "</div></section>" +
      '<section class="x-sec"><h2 class="x-sec__h"><b>Month by month</b></h2><div class="x-card"><div class="x-ytiles">' + tiles + "</div></div></section>" +
      reviewCard(Y, "Yearly review", [["well", "What went well this year?", "Proudest moments…"], ["improve", "What to improve?", "Lessons for next year…"], ["next", "Next year’s focus", "Next year I will…"]]);
  }

  /* ---- Goals + Projects lists ---- */
  function filterChips(act, cur, opts) {
    return '<div class="x-chips" role="group" aria-label="Filter">' + opts.map((o) => '<button class="x-chip" type="button" data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (cur === o[0]) + '">' + o[1] + "</button>").join("") + "</div>";
  }
  function goalsHTML() {
    const n = (s) => state.goals.filter((g) => g.status === s).length;
    const list = sortGoals(state.goals.filter((g) => goalFilter === "all" || g.status === goalFilter));
    let h = '<div class="x-pbtns">' + filterChips("gfilter", goalFilter, [["active", "Active " + n("active")], ["achieved", "Achieved " + n("achieved")], ["paused", "Paused " + n("paused")], ["all", "All"]]) + '<button class="x-go" type="button" data-act="newgoal">+ Goal</button></div>';
    h += '<div class="x-goals">' + (list.length ? list.map((g) => {
      const p = goalProgress(g), late = g.status === "active" && g.due && g.due < todayIso();
      return '<div class="x-goal ' + catCls(g.cat) + (g.status === "achieved" ? " is-achieved" : "") + '" data-id="' + esc(g.id) + '">' +
        '<button class="x-goal__main" type="button" data-act="opengoal" data-id="' + esc(g.id) + '"><b>' + (g.status === "achieved" ? "🏆 " : "") + esc(g.title) + "</b>" +
        '<span class="x-meta"><span class="x-cat ' + catCls(g.cat) + '">' + g.cat + "</span>" + badge(hzLabel(g)) + (g.due ? badge((late ? "Overdue · " : "By ") + fmtD(g.due, { day: "numeric", month: "short" }), late ? "late" : "") : "") + (g.status === "paused" ? badge("Paused", "warn") : "") + "</span>" +
        (g.why ? '<span class="x-goal__why">“' + esc(g.why) + "”</span>" : "") + "</button>" +
        '<div class="x-pbar" role="progressbar" aria-label="Progress" aria-valuenow="' + Math.round(p.pct * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="--p:' + pctStr(p.pct) + '"></i></div>' +
        '<div class="x-goal__foot"><span>' + esc(p.label) + " · " + Math.round(p.pct * 100) + "%</span>" +
        (g.measure === "count" && g.status !== "achieved" ? '<button class="x-icon" type="button" data-act="gminus" data-id="' + esc(g.id) + '" aria-label="Decrease progress">−</button><button class="x-icon" type="button" data-act="gplus" data-id="' + esc(g.id) + '" aria-label="Increase progress">+</button>' : "") + "</div></div>";
    }).join("") : '<ul class="x-list">' + emptyHTML(goalFilter === "active" ? "No active goals" : "Nothing here", goalFilter === "active" ? "Set a goal for the week, month, quarter or year. Tap + Goal." : "", goalFilter === "active" ? "🎯" : "") + "</ul>") + "</div>";
    return h;
  }
  function projectsHTML() {
    const T = todayIso();
    const list = state.projects.filter((p) => projFilter === "all" || (projFilter === "done" ? p.status === "done" : p.status !== "done"))
      .sort((a, b) => (a.status === "done") - (b.status === "done") || P_ORDER[a.status] - P_ORDER[b.status] || (a.due || "9").localeCompare(b.due || "9") || a.created - b.created);
    const open = state.projects.filter((p) => p.status !== "done").length;
    let h = '<div class="x-pbtns">' + filterChips("pfilter", projFilter, [["open", "Open " + open], ["done", "Done " + (state.projects.length - open)], ["all", "All"]]) + '<button class="x-go" type="button" data-act="newproj">+ Project</button></div>';
    h += '<div class="x-goals">' + (list.length ? list.map((p) => {
      const pr = projProgress(p), g = findGoal(p.goal), late = p.status !== "done" && p.due && p.due < T;
      const st = p.status === "done" ? "ok" : p.status === "hold" ? "warn" : "";
      return '<div class="x-goal ' + catCls(p.cat) + (p.status === "done" ? " is-achieved" : "") + '" data-id="' + esc(p.id) + '">' +
        '<button class="x-goal__main" type="button" data-act="openproj" data-id="' + esc(p.id) + '"><b>📁 ' + esc(p.name) + "</b>" +
        '<span class="x-meta"><span class="x-cat ' + catCls(p.cat) + '">' + p.cat + "</span>" + badge(P_STATUS_LABEL[p.status], st) + (p.due ? badge((late ? "Overdue · " : "Due ") + fmtD(p.due, { day: "numeric", month: "short" }), late ? "late" : "") : "") + "</span>" +
        (g ? '<span class="x-goal__why">🎯 ' + esc(g.title) + "</span>" : "") + "</button>" +
        '<div class="x-pbar" role="progressbar" aria-label="Progress" aria-valuenow="' + Math.round(pr.pct * 100) + '" aria-valuemin="0" aria-valuemax="100"><i style="--p:' + pctStr(pr.pct) + '"></i></div>' +
        '<div class="x-goal__foot"><span>' + (pr.total ? pr.done + " / " + pr.total + " done · " + pr.tasksDone + "/" + pr.tasks + " tasks, " + pr.msDone + "/" + pr.ms + " milestones" : "Add tasks or milestones") + "</span></div></div>";
    }).join("") : '<ul class="x-list">' + emptyHTML(projFilter === "done" ? "No finished projects yet" : "No projects yet", projFilter === "done" ? "" : "Group related tasks and milestones. Tap + Project.", projFilter === "done" ? "" : "📁") + "</ul>") + "</div>";
    return h;
  }

  /* ---- Render + events ---- */
  // force: re-render even while a plan field has focus (otherwise wait until it loses focus, so typing is never interrupted)
  function renderPlan(force) {
    if (tab && tab !== "plan" && !force) { dirty.plan = true; return; }
    const wrap = $("planWrap"), ae = document.activeElement;
    if (!force && ae && wrap.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) { planDirty = true; return; }
    planDirty = false;
    const seg = settings.planSeg;
    $$("#planSeg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.s === seg));
    wrap.innerHTML = seg === "goals" ? goalsHTML() : seg === "projects" ? projectsHTML() : plannerHTML();
    const ag = state.goals.filter((g) => g.status === "active").length, op = state.projects.filter((p) => p.status !== "done").length;
    $("planCount").textContent = ag + (ag === 1 ? " goal" : " goals") + " · " + op + (op === 1 ? " project" : " projects");
  }
  $("planWrap").addEventListener("focusout", () => setTimeout(() => { if (planDirty && !$("planWrap").contains(document.activeElement)) renderPlan(); }, 0));
  function setPlanSeg(s) { settings.planSeg = s; saveSettings(); renderPlan(true); fabLabel(); }
  $("planSeg").onclick = (e) => { const b = e.target.closest("button[data-s]"); if (b) setPlanSeg(b.dataset.s); };
  function stepPlan(n) {
    const v = settings.planView;
    if (!n) planDate = todayIso();
    else if (v === "day") planDate = addDays(planDate, n);
    else if (v === "week") planDate = addDays(planDate, 7 * n);
    else if (v === "month") { const d = fromIso(planDate); planDate = iso(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
    else planDate = String(+planDate.slice(0, 4) + n) + "-01-01";
    if (n && v !== "day" && periodKey(v, planDate) === periodKey(v, todayIso())) planDate = todayIso();
    renderPlan(true);
  }
  function openPlanner(view, d) { settings.planSeg = "planner"; settings.planView = view; saveSettings(); planDate = d || todayIso(); if (tab !== "plan") showTab("plan"); else renderPlan(true); fabLabel(); }
  $("planWrap").addEventListener("input", (e) => {
    const el = e.target.closest(".js-pf"); if (!el) return;
    planField(el.dataset.pk, el.dataset.f, el.value, el.dataset.i != null ? +el.dataset.i : null);
    if (el.dataset.f === "top") { const c = el.parentNode.querySelector(".x-check"); if (c) c.disabled = !el.value.trim(); }
    queuePlanSave();
  });
  $("planWrap").addEventListener("change", (e) => {
    const el = e.target.closest("select[data-act]"); if (!el) return;
    const i = +el.dataset.i, k = el.dataset.act === "toppick" ? planDate : weekKey(planDate);
    if (el.dataset.act === "toppick") { if (!el.value) return; planField(k, "top", { t: "", task: el.value, done: undefined }, i); }
    else planField(k, "outcomes", { goal: el.value || undefined }, i);
    save(); renderPlan(true); renderPlanStrip();
  });
  $("planWrap").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (!b || b.tagName === "SELECT") return;
    const a = b.dataset.act, id = b.dataset.id;
    if (a === "pview") { settings.planView = b.dataset.v; saveSettings(); if (b.dataset.v === "day" && planDate.length !== 10) planDate = todayIso(); renderPlan(true); }
    else if (a === "pnav") stepPlan(+b.dataset.n);
    else if (a === "goday") openPlanner("day", b.dataset.d);
    else if (a === "gomonth") openPlanner("month", b.dataset.d);
    else if (a === "mood") { const v = +b.dataset.v, k = planDate; planField(k, "mood", planOf(k).mood === v ? 0 : v); save(); renderPlan(true); vibrate(6); }
    else if (a === "toptick") { const k = planDate, it = (planOf(k).top || [])[+b.dataset.i] || {}; if (!it.t) return; planField(k, "top", { done: it.done ? undefined : true }, +b.dataset.i); save(); renderPlan(true); vibrate(8); }
    else if (a === "topclear") { planField(planDate, "top", { t: "", task: undefined, done: undefined }, +b.dataset.i); save(); renderPlan(true); }
    else if (a === "topdone") {
      const it = (planOf(planDate).top || [])[+b.dataset.i] || {}, t = findTask(it.task); if (!t) return;
      if (t.done) { setDone(t, false); renderAll(); toast("Marked not done"); } else completeTask(t, null);
      renderPlan(true);
    }
    else if (a === "opentask") { const t = findTask(id); if (t) openTaskSheet(t); }
    else if (a === "opengoal") { const g = findGoal(id); if (g) openGoalSheet(g); }
    else if (a === "openproj") { const p = findProject(id); if (p) openProjSheet(p); }
    else if (a === "newgoal") openGoalSheet(null, { horizon: b.dataset.h, due: b.dataset.due });
    else if (a === "newproj") openProjSheet(null);
    else if (a === "gfilter") { goalFilter = b.dataset.v; renderPlan(true); }
    else if (a === "pfilter") { projFilter = b.dataset.v; renderPlan(true); }
    else if (a === "gplus" || a === "gminus") bumpGoal(findGoal(id), a === "gplus" ? 1 : -1);
  });
  function bumpGoal(g, n) {
    if (!g) return;
    g.current = Math.max(0, Math.round((g.current + n) * 100) / 100); save(); vibrate(6);
    const won = checkGoalsAchieved();
    renderPlan(true); renderPlanStrip();
    if (won.length) celebrateGoal(won[0], () => { won.forEach((x) => { x.status = "active"; x.achievedAt = 0; x.current = Math.max(0, x.current - n); }); save(); renderAll(); });
  }

  /* ---- Today: this week's focus + top 2 active goals ---- */
  function renderPlanStrip() {
    const T = todayIso(), wp = planOf(weekKey(T)), goals = sortGoals(state.goals.filter((g) => g.status === "active")).slice(0, 2);
    $("planStrip").innerHTML = '<button type="button" class="x-ps__focus" data-go="week"><span class="x-ps__em" aria-hidden="true">🎯</span><span><small>This week’s focus</small><b class="' + (wp.focus ? "" : "is-empty") + '">' + esc(wp.focus || "Set a focus for the week") + '</b></span><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>' +
      (goals.length ? '<div class="x-ps__goals">' + goals.map((g) => goalMini(g, "stripgoal")).join("") + "</div>" : "");
  }
  $("planStrip").onclick = (e) => {
    const b = e.target.closest("[data-go], [data-act]"); if (!b) return;
    if (b.dataset.go === "week") openPlanner("week", todayIso());
    else { settings.planSeg = "goals"; goalFilter = "active"; saveSettings(); if (tab !== "plan") showTab("plan"); else renderPlan(true); fabLabel(); }
  };

  /* ---- Goal sheet ---- */
  let editingGoal = null, gHzVal = "year", gMeasureVal = "tasks", gStatusVal = "active";
  const pressV = (group, val) => $$("button", group).forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === val));
  function paintGoalSheet() {
    pressV($("gHz"), gHzVal); pressV($("gMeasure"), gMeasureVal); pressV($("gStatus"), gStatusVal);
    $("gArch").hidden = !editingGoal || gStatusVal !== "achieved"; // v7: archive finished goals
    $("gCountRow").hidden = gMeasureVal !== "count";
    const g = editingGoal;
    if (gMeasureVal === "tasks") {
      const ts = g ? goalTasks(g) : [], d = ts.filter((t) => t.done).length;
      $("gTasksInfo").textContent = (ts.length ? d + " of " + ts.length + " linked tasks done. " : "No linked tasks yet. ") + "Link tasks in the task editor (Goal), or link a project to this goal.";
    } else $("gTasksInfo").textContent = "Use + and − on the goal card to count progress.";
  }
  function openGoalSheet(g, preset) {
    preset = preset || {};
    editingGoal = g;
    $("gsH").textContent = g ? "Edit goal" : "New goal";
    $("gTitle").value = g ? g.title : ""; $("gWhy").value = g ? g.why : "";
    $("gDue").value = g ? g.due : preset.due || "";
    fillTagSelect($("gCat"), g ? g.cat : DEFAULT_CAT);
    gHzVal = g ? g.horizon : HORIZONS.indexOf(preset.horizon) > -1 ? preset.horizon : "year";
    gMeasureVal = g ? g.measure : "tasks"; gStatusVal = g ? g.status : "active";
    $("gTarget").value = g && g.target ? g.target : ""; $("gUnit").value = g ? g.unit : ""; $("gCurrent").value = g && g.current ? g.current : "";
    $("gDel").hidden = !g;
    paintGoalSheet();
    openOverlay($("goalSheet"), null);
    if (!g) { try { $("gTitle").focus({ preventScroll: true }); } catch (e) {} }
  }
  $("gHz").onclick = (e) => { const b = e.target.closest("button"); if (b) { gHzVal = b.dataset.v; paintGoalSheet(); } };
  $("gMeasure").onclick = (e) => { const b = e.target.closest("button"); if (b) { gMeasureVal = b.dataset.v; paintGoalSheet(); } };
  $("gStatus").onclick = (e) => { const b = e.target.closest("button"); if (b) { gStatusVal = b.dataset.v; paintGoalSheet(); } };
  function saveGoalSheet() {
    const title = $("gTitle").value.trim();
    if (!title) { $("gTitle").focus(); toast("A goal needs a title"); return null; }
    const target = numOr0($("gTarget").value);
    if (gMeasureVal === "count" && !target) { $("gTarget").focus(); toast("Set a target number, or track by linked tasks"); return null; }
    const isNew = !editingGoal, g = editingGoal || { id: uid(), created: Date.now() };
    const was = g.status;
    const n = normGoal(Object.assign({}, g, { title, why: $("gWhy").value, cat: $("gCat").value, horizon: gHzVal, due: $("gDue").value, measure: gMeasureVal, target, unit: $("gUnit").value, current: $("gCurrent").value, status: gStatusVal, hKey: "" }));
    // The period the goal is for: its target date's; without one, the period it was set in (kept on edit).
    n.hKey = n.due ? hKeyOf(n.horizon, n.due) : !isNew && g.horizon === n.horizon && g.hKey ? g.hKey : hKeyOf(n.horizon, todayIso());
    if (n.status === "achieved") n.achievedAt = was === "achieved" && g.achievedAt ? g.achievedAt : Date.now();
    if (isNew) state.goals.push(n); else Object.assign(g, n);
    const goal = isNew ? n : g;
    save(); editingGoal = null; closeOverlay($("goalSheet"), false);
    const won = checkGoalsAchieved();
    if (won.length) celebrateGoal(won[0]);
    else if (goal.status === "achieved" && was !== "achieved") celebrateGoal(goal);
    else { renderAll(); toast(isNew ? "Goal added 🎯" : "Goal updated"); }
    return goal;
  }
  closers.goalSheet = (fromPop) => { editingGoal = null; closeOverlay($("goalSheet"), fromPop); };
  $("gSave").onclick = saveGoalSheet;
  $("gCancel").onclick = () => closers.goalSheet(false);
  $("gDel").onclick = () => { const g = editingGoal; if (!g) return; closers.goalSheet(false); planToBin("goal", g, "trash"); };
  $("gArch").onclick = () => { const g = editingGoal; if (!g) return; closers.goalSheet(false); planToBin("goal", g, "archive"); };
  // Goals and projects go to the Trash or Archive with their links intact, so Undo / Restore is exact.
  function planToBin(kind, x, where) {
    const undo = toBin(kind, x, where); renderAll();
    toast((where === "trash" ? "Moved to Trash" : "Archived") + ": " + (x.title || x.name), "Undo", () => { if (undo()) { renderAll(); toast("Restored"); } }, 5000);
  }
  function deleteGoal(g) {
    state.goals = state.goals.filter((x) => x !== g);
    state.tasks.forEach((t) => { if (t.goal === g.id) t.goal = ""; });
    state.projects.forEach((p) => { if (p.goal === g.id) p.goal = ""; });
    Object.keys(state.plans).forEach((k) => (state.plans[k].outcomes || []).forEach((o) => { if (o && o.goal === g.id) delete o.goal; }));
    save();
  }

  /* ---- Project sheet ---- */
  let editingProj = null, pdraft = null, pStatusVal = "active";
  function renderProjDraft() {
    const md = pdraft.ms.filter((m) => m.done).length;
    $("pMsN").textContent = pdraft.ms.length ? md + "/" + pdraft.ms.length : "";
    $("pMs").innerHTML = pdraft.ms.map((m, i) => '<li class="x-sub' + (m.done ? " is-done" : "") + '" data-i="' + i + '"><button class="x-check" type="button" aria-label="' + (m.done ? "Mark milestone not done" : "Mark milestone done") + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button><input type="text" value="' + esc(m.t) + '" aria-label="Milestone" /><button class="x-rm" type="button" aria-label="Remove milestone">✕</button></li>').join("");
    const ts = editingProj ? projTasks(editingProj) : [];
    const rows = ts.map((t) => '<li class="x-sub' + (t.done ? " is-done" : "") + '" data-id="' + esc(t.id) + '"><button class="x-check" type="button" aria-label="' + (t.done ? "Mark not done: " : "Complete: ") + esc(t.title) + '"><i><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 5"/></svg></i></button><input type="text" value="' + esc(t.title) + (t.due ? " · " + esc(fmtDue(t.due)) : "") + '" readonly aria-label="Task" /></li>')
      .concat(pdraft.newTasks.map((x, i) => '<li class="x-sub" data-n="' + i + '"><button class="x-check" type="button" disabled aria-label="New task"><i></i></button><input type="text" value="' + esc(x) + '" readonly aria-label="New task" /><button class="x-rm" type="button" aria-label="Remove new task">✕</button></li>'));
    $("pTaskN").textContent = ts.length ? ts.filter((t) => t.done).length + "/" + ts.length : "";
    $("pTasks").innerHTML = rows.join("");
  }
  function openProjSheet(p) {
    editingProj = p;
    pdraft = { ms: p ? p.ms.map((m) => ({ id: m.id, t: m.t, done: m.done })) : [], newTasks: [] };
    $("psH").textContent = p ? "Edit project" : "New project";
    $("pName").value = p ? p.name : ""; $("pDue").value = p ? p.due : ""; $("pMsIn").value = ""; $("pTaskIn").value = "";
    fillTagSelect($("pCat"), p ? p.cat : DEFAULT_CAT); fillGoalSelect($("pGoal"), p ? p.goal : "", "No goal");
    pStatusVal = p ? p.status : "active"; pressV($("pStatus"), pStatusVal);
    $("pDel").hidden = !p; $("pArch").hidden = !p || pStatusVal !== "done";
    renderProjDraft();
    openOverlay($("projSheet"), null);
    if (!p) { try { $("pName").focus({ preventScroll: true }); } catch (e) {} }
  }
  $("pStatus").onclick = (e) => { const b = e.target.closest("button"); if (b) { pStatusVal = b.dataset.v; pressV($("pStatus"), pStatusVal); $("pArch").hidden = !editingProj || pStatusVal !== "done"; } };
  function addMs() { const v = $("pMsIn").value.trim(); if (!v) return; pdraft.ms.push({ id: uid(), t: v.slice(0, 200), done: false }); $("pMsIn").value = ""; renderProjDraft(); $("pMsIn").focus(); }
  $("pMsAdd").onclick = addMs;
  $("pMsIn").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addMs(); } };
  $("pMs").onclick = (e) => {
    const li = e.target.closest(".x-sub"); if (!li) return; const i = +li.dataset.i;
    if (e.target.closest(".x-check")) { pdraft.ms[i].done = !pdraft.ms[i].done; vibrate(6); renderProjDraft(); }
    else if (e.target.closest(".x-rm")) { pdraft.ms.splice(i, 1); renderProjDraft(); }
  };
  $("pMs").oninput = (e) => { const li = e.target.closest(".x-sub"); if (li) pdraft.ms[+li.dataset.i].t = e.target.value; };
  function addProjTask() { const v = $("pTaskIn").value.trim(); if (!v) return; pdraft.newTasks.push(v.slice(0, 500)); $("pTaskIn").value = ""; renderProjDraft(); $("pTaskIn").focus(); }
  $("pTaskAdd").onclick = addProjTask;
  $("pTaskIn").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); addProjTask(); } };
  $("pTasks").onclick = (e) => {
    const li = e.target.closest(".x-sub"); if (!li) return;
    if (li.dataset.n != null) { if (e.target.closest(".x-rm")) { pdraft.newTasks.splice(+li.dataset.n, 1); renderProjDraft(); } return; }
    const t = findTask(li.dataset.id); if (!t || !e.target.closest(".x-check")) return;
    if (t.done) setDone(t, false); else { setDone(t, true); const won = checkGoalsAchieved(); if (won.length) celebrateGoal(won[0]); }
    vibrate(8); renderProjDraft(); renderAll();
  };
  function saveProjSheet() {
    const name = $("pName").value.replace(/\s+/g, " ").trim();
    if (!name) { $("pName").focus(); toast("A project needs a name"); return null; }
    const isNew = !editingProj, p = editingProj || { id: uid(), created: Date.now() };
    const wasDone = p.status === "done";
    const n = normProject(Object.assign({}, p, { name, cat: $("pCat").value, goal: findGoal($("pGoal").value) ? $("pGoal").value : "", due: $("pDue").value, status: pStatusVal, ms: pdraft.ms }));
    if (isNew) state.projects.push(n); else Object.assign(p, n);
    const proj = isNew ? n : p;
    if ($("pTaskIn").value.trim()) addProjTask();
    pdraft.newTasks.forEach((title) => addTaskFrom({ title, tag: proj.cat, project: proj.id }));
    save(); editingProj = null; closeOverlay($("projSheet"), false);
    const won = checkGoalsAchieved();
    if (won.length) celebrateGoal(won[0]);
    else if (proj.status === "done" && !wasDone) { confetti(50); renderAll(); toast("Project done! 🎉"); }
    else { renderAll(); toast(isNew ? "Project added 📁" : "Project updated"); }
    return proj;
  }
  closers.projSheet = (fromPop) => { editingProj = null; closeOverlay($("projSheet"), fromPop); };
  $("pSave").onclick = saveProjSheet;
  $("pCancel").onclick = () => closers.projSheet(false);
  $("pDel").onclick = () => { const p = editingProj; if (!p) return; closers.projSheet(false); planToBin("project", p, "trash"); };
  $("pArch").onclick = () => { const p = editingProj; if (!p) return; closers.projSheet(false); planToBin("project", p, "archive"); };

  /* ================= Settings: theme, start, week, backup ================= */
  function backupJSON() { return JSON.stringify(serialise({ exported: new Date().toISOString(), appVersion: APP_VERSION, build: APP_BUILD, schema: SCHEMA_DOC }), null, 2); }
  // v7: the file export carries every note image as base64 (asks first when that makes the file large).
  function exportBackup() {
    const st = imgStats(), done = (imgs) => saveBackupFile(imgs);
    if (!st.n) { done(null); return Promise.resolve(true); }
    const big = st.bytes > 15 * 1048576;
    const withImgs = !big || confirm("Your notes have " + st.n + " images (" + fmtBytes(st.bytes) + "). Including them makes the backup about " + fmtBytes(Math.round(st.bytes * 1.37)) + ".\n\nOK: include images · Cancel: back up without images");
    if (!withImgs) { done(null); return Promise.resolve(true); }
    return exportImages().then((m) => { done(m); return true; });
  }
  function saveBackupFile(imgs) {
    const json = imgs && Object.keys(imgs).length ? JSON.stringify(serialise({ exported: new Date().toISOString(), appVersion: APP_VERSION, build: APP_BUILD, schema: SCHEMA_DOC, images: imgs }), null, 2) : backupJSON();
    const blob = new Blob([json], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "birdsvee-backup-" + todayIso() + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    settings.lastExport = Date.now(); saveSettings(); renderNudge();
  }
  function setFine() {
    const last = settings.lastExport ? "Last export: " + new Date(settings.lastExport).toLocaleDateString(DLOC(), { day: "numeric", month: "short", year: "numeric" }) + "." : "No backup exported yet.";
    $("setFine").textContent = persistent ? "Saved on this device. " + last : "This browser is blocking storage, so changes last only this visit. Export a backup to keep them.";
  }
  function openSettings() {
    $("setMsg").textContent = "";
    applyThemeButtons(); paintAppearance(); $("sStart").value = settings.start; $("sWeek").value = String(settings.weekStart);
    paintBinButtons(); paintStorage(); $("sHijri").value = String(hijriAdj()); paintHijriHint();
    setFine(); renderNotifState(); paintV6Settings(); renderFirstRun(); if (syncApi) syncApi.paint();
    openOverlay($("settings"), null);
  }
  $("sExClear").onclick = () => {
    const n = clearExamples();
    $("setMsg").textContent = n ? (settings.lang === "bn" ? bnDigits(String(n)) + "টি উদাহরণ মুছে ফেলা হয়েছে।" : n + (n === 1 ? " example removed." : " examples removed.")) : (settings.lang === "bn" ? "কোনো উদাহরণ বাকি নেই।" : "No example items left.");
  };
  function applyThemeButtons() { const v = currentTheme(); $$("#sTheme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === v)); }
  $$(".js-settings").forEach((b) => { b.onclick = openSettings; });
  $("closeSet").onclick = () => closeOverlay($("settings"), false);
  $("sTheme").onclick = (e) => { const b = e.target.closest("button"); if (b) applyTheme(b.dataset.v); };
  $("sStart").onchange = function () { settings.start = this.value; saveSettings(); };
  // Appearance controls
  $("sScenes").innerHTML = SCENES.map((n) => '<button type="button" class="x-scene" data-v="' + n + '" aria-pressed="false" style="background-image:url(' + SCENE_THUMB[n] + ')"><span>' + SCENE_LABEL[n] + "</span></button>").join("");
  $("sAccent").innerHTML = ACCENTS.map((a) => '<button type="button" class="x-swatch" data-v="' + a + '" aria-pressed="false" aria-label="' + a[0].toUpperCase() + a.slice(1) + ' accent"></button>').join("");
  function paintAppearance() {
    const mode = settings.bg === "auto" || settings.bg === "off" ? settings.bg : "fixed";
    $$("#sBgMode button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === mode));
    $$("#sScenes button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === settings.bg));
    $("sScenes").classList.toggle("is-auto", mode === "auto");
    $("sScenes").setAttribute("data-now", periodOf(clock()));
    $("sBgHint").textContent = mode === "auto" ? "Changes with the time of day. Now: " + SCENE_LABEL[periodOf(clock())] + "." : mode === "off" ? "Plain gradient, no photo." : SCENE_LABEL[settings.bg] + " all day.";
    $("sDim").value = String(settings.bgDim); $("sDimVal").textContent = settings.bgDim + "%";
    $("sDim").disabled = $("sBgAll").disabled = mode === "off";
    $("sBgAll").checked = settings.bgAll;
    $$("#sAccent button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === settings.accent));
    $$("#sText button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === settings.textSize));
    if (document.activeElement !== $("sName")) $("sName").value = settings.name;
    $("sSalam").checked = settings.salam;
  }
  function setAppearance(k, v) { settings[k] = v; if (k === "name") settings.nameAsked = true; normAppearance(settings); saveSettings(); applyAppearance(false); paintAppearance(); if (k === "name" || k === "salam") { renderGreeting(); renderFirstRun(); } }
  $("sBgMode").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    setAppearance("bg", b.dataset.v === "fixed" ? (SCENES.indexOf(settings.bg) > -1 ? settings.bg : periodOf(clock())) : b.dataset.v);
  };
  $("sScenes").onclick = (e) => { const b = e.target.closest("button"); if (b) setAppearance("bg", b.dataset.v); };
  $("sDim").oninput = function () { setAppearance("bgDim", +this.value); };
  $("sBgAll").onchange = function () { setAppearance("bgAll", this.checked); };
  $("sAccent").onclick = (e) => { const b = e.target.closest("button"); if (b) setAppearance("accent", b.dataset.v); };
  $("sText").onclick = (e) => { const b = e.target.closest("button"); if (b) setAppearance("textSize", b.dataset.v); };
  $("sName").oninput = function () { setAppearance("name", this.value); };
  $("sName").onblur = function () { this.value = settings.name; };
  $("sSalam").onchange = function () { setAppearance("salam", this.checked); };
  $("sWeek").onchange = function () { settings.weekStart = +this.value; saveSettings(); renderAll(); };
  $("exportBtn").onclick = () => { $("setMsg").textContent = "Preparing backup…"; Promise.resolve(exportBackup()).then(() => { setFine(); $("setMsg").textContent = "Backup downloaded."; }); };
  $("copyBtn").onclick = () => {
    $("pasteMore").open = true; const box = $("pasteBox"); box.value = backupJSON(); box.focus(); box.select();
    const done = () => { $("setMsg").textContent = "Backup copied, and it's in the box above too." + (imgStats().n ? " Images aren't included in a copied backup; use Export file for them." : ""); settings.lastExport = Date.now(); saveSettings(); setFine(); renderNudge(); };
    const manual = () => { $("setMsg").textContent = "Backup is in the box above. Select all and copy it."; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(box.value).then(done, manual); else manual();
  };
  function importText(txt, mode) {
    let d, raw;
    try { raw = JSON.parse(txt); d = normalise(raw); } catch (e) { $("setMsg").textContent = "That doesn't look like a valid backup."; return false; }
    mode = mode || importMode();
    const imgs = raw && raw.images && typeof raw.images === "object" ? raw.images : null;
    const after = () => { if (imgs) importImages(imgs).then((n) => { if (n) { renderAll(); $("setMsg").textContent += " " + n + (n === 1 ? " image" : " images") + " restored."; if (overlays.indexOf($("settings")) > -1) paintStorage(); } }); };
    if (mode === "merge") {
      const r = mergeState(state, d); state = r.state; save(); flushSave(); renderAll();
      $("setMsg").textContent = "Merged: " + r.added + " new, " + r.updated + " updated, " + r.kept + " kept as they were.";
      after();
      return true;
    }
    if ((state.tasks.length || state.notes.length || state.goals.length || state.projects.length) && !confirm("Replace everything in BirdsVee with this backup (" + d.tasks.length + " tasks, " + d.notes.length + " notes, " + d.goals.length + " goals, " + d.projects.length + " projects)?")) return false;
    state = d; save(); flushSave(); renderAll();
    $("setMsg").textContent = "Imported " + state.tasks.length + (state.tasks.length === 1 ? " task and " : " tasks and ") + state.notes.length + (state.notes.length === 1 ? " note" : " notes") + (state.goals.length || state.projects.length ? ", " + state.goals.length + (state.goals.length === 1 ? " goal" : " goals") + " and " + state.projects.length + (state.projects.length === 1 ? " project" : " projects") : "") + (state.bills.length ? ", " + state.bills.length + (state.bills.length === 1 ? " payment" : " payments") : "") + ".";
    after(); if (!imgs) gcImagesSoon();
    return true;
  }
  $("importFile").onchange = function () { const f = this.files[0]; if (!f) return; f.text().then(importText); this.value = ""; };
  $("pasteBtn").onclick = () => {
    const v = $("pasteBox").value.trim();
    if (!v) { $("setMsg").textContent = "Paste a backup into the box first."; return; }
    importText(v);
  };
  $("freshBtn").onclick = () => {
    const bn = settings.lang === "bn";
    if (!confirm(bn ? "নতুন করে শুরু করবেন? এতে শুধু এই ডিভাইসের সব কাজ, নোট, ছবি, লক্ষ্য, প্রজেক্ট, পরিকল্পনা, পেমেন্ট, আর্কাইভ আর ট্র্যাশ মুছে যাবে। আপনার ক্লাউড কপিতে হাত দেওয়া হবে না, অন্য ডিভাইসের ডেটাও যেমন আছে তেমন থাকবে। এই ডিভাইসে সিঙ্ক বন্ধ হবে; আবার চালু করলে ডেটা নেমে আসবে।"
      : "Start fresh on this device only? This deletes all tasks, notes, images, goals, projects, plans, payments, the Archive and the Trash on this device. Your cloud copy is not touched and your other devices keep their data. Sync is turned off here; turn it on again to download your data.")) return;
    if (syncApi) syncApi.localReset(false); // F09: before the wipe is saved, so nothing is pushed
    state = emptyState(); save(); flushSave(); gcImagesSoon();
    $("pasteBox").value = ""; renderAll();
    $("setMsg").textContent = bn ? "শুধু এই ডিভাইসের ডেটা মোছা হয়েছে। আপনার ক্লাউড কপি আর অন্য ডিভাইস যেমন ছিল তেমন আছে। এই ডিভাইসে সিঙ্ক এখন বন্ধ; সেগুলো নামাতে আবার সিঙ্ক চালু করুন।"
      : "Data cleared on this device only. Your cloud copy and other devices are unchanged. Sync is now off here; turn sync on again to download them.";
  };
  fillTagSelect($("qTag"), "", true); fillTagSelect($("eTag"), DEFAULT_CAT);

  /* ================= Storage banner ================= */
  function renderBanner() { $("banner").hidden = persistent || settings.bannerHidden; }
  $("bannerX").onclick = () => { settings.bannerHidden = true; $("banner").hidden = true; };

  /* ================= Keep in sync: other tabs, day rollover, app resume ================= */
  window.addEventListener("storage", (e) => {
    if (e.key === THEME_KEY) { if (e.newValue === "light" || e.newValue === "dark") root.setAttribute("data-theme", e.newValue); else root.removeAttribute("data-theme"); syncThemeMeta(); return; }
    if (e.key === SET_KEY) {
      try { const o = JSON.parse(e.newValue || "{}") || {}; Object.keys(APPEAR_DEFAULTS).forEach((k) => { if (k in o) settings[k] = o[k]; }); normAppearance(settings); applyAppearance(false); renderGreeting(); } catch (err) {}
      return;
    }
    if (e.key !== KEY || overlays.length) return;
    try { const d = readStore(); if (d) { state = d; renderAll(); } } catch (err) {}
  });
  let lastDay = todayIso();
  function checkDay() {
    const T = todayIso();
    if (T !== lastDay) { lastDay = T; purgeTrash(); renderAll(); }
    else if (state.tasks.some((t) => t.time && t.due === T && !t.done)) renderAll(); // timed tasks turn red when due
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { lastDay = ""; applyPlannedFocus(); purgeTrash(); checkDay(); checkReminders(); bgTick(); }
    else { if (overlays.indexOf($("editor")) > -1) { clearTimeout(commitT); commitEditor(); } clearTimeout(planSaveT); flushSave(); }
  });
  window.addEventListener("pagehide", () => { if (overlays.indexOf($("editor")) > -1) commitEditor(); if (planSaveT) { clearTimeout(planSaveT); planSaveT = 0; } flushSave(); });
  window.addEventListener("beforeunload", () => { if (saveT) flushSave(); });
  setInterval(checkDay, 60000);
  setInterval(checkReminders, 15000);
  setInterval(bgTick, 60000); // scene + greeting follow the clock

  /* ================= v6 Deen: static prayer times for Dhaka (no network) =================
     Standard astronomical method (PrayTimes.org formulas): University of Islamic Sciences, Karachi
     (Fajr 18°, Isha 18°), Hanafi Asr (shadow ×2) as widely used in Bangladesh. Dhaka 23.8103°N 90.4125°E, UTC+6, no DST.
     Checked against IslamicFinder (Karachi method) for Dhaka, Oct 2026: within ±3 minutes. */
  const PRAYER_LOC = { lat: 23.8103, lng: 90.4125, tz: 6 };
  const PRAYER_NAMES = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
  function prayerTimes(dateIso, opt) {
    opt = opt || {};
    const loc = PRAYER_LOC, asrF = opt.shafi ? 1 : 2;
    const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
    const y = +dateIso.slice(0, 4), m = +dateIso.slice(5, 7), d = +dateIso.slice(8, 10);
    // Julian day at local midnight minus longitude correction (as PrayTimes does).
    const yy = m <= 2 ? y - 1 : y, mm = m <= 2 ? m + 12 : m, A = Math.floor(yy / 100), B = 2 - A + Math.floor(A / 4);
    const jd0 = Math.floor(365.25 * (yy + 4716)) + Math.floor(30.6001 * (mm + 1)) + d + B - 1524.5 - loc.lng / 360;
    const sun = (jd) => {
      const D = jd - 2451545.0, g = rad((357.529 + 0.98560028 * D) % 360), q = (280.459 + 0.98564736 * D) % 360;
      const L = rad((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) % 360), e = rad(23.439 - 0.00000036 * D);
      const RA = deg(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))) / 15;
      const eqt = q / 15 - ((RA % 24) + 24) % 24;
      return { decl: Math.asin(Math.sin(e) * Math.sin(L)), eqt: ((eqt + 12) % 24 + 24) % 24 - 12 };
    };
    const midDay = (t) => { const s = sun(jd0 + t / 24); return 12 - s.eqt; };
    const angleTime = (angle, t, ccw) => {
      const s = sun(jd0 + t / 24), noon = 12 - s.eqt, lat = rad(loc.lat);
      const v = (-Math.sin(rad(angle)) - Math.sin(s.decl) * Math.sin(lat)) / (Math.cos(s.decl) * Math.cos(lat));
      if (v < -1 || v > 1) return NaN;
      const h = deg(Math.acos(v)) / 15;
      return noon + (ccw ? -h : h);
    };
    const asrTime = (t) => { const s = sun(jd0 + t / 24), lat = rad(loc.lat); const a = -deg(Math.atan(1 / (asrF + Math.tan(Math.abs(lat - s.decl))))); return angleTime(a, t, false); };
    // Two refinement passes, starting from rough guesses (hours).
    let t = [5, 6, 12, 13, 18, 18];
    for (let i = 0; i < 2; i++) {
      t = [angleTime(18, t[0], true), angleTime(0.833, t[1], true), midDay(t[2]), asrTime(t[3]), angleTime(0.833, t[4], false), angleTime(18, t[5], false)];
    }
    const adj = loc.tz - loc.lng / 15; // to local clock
    const safety = [0, 0, 1, 0, 1, 0]; // minutes: Dhuhr just after zenith, Maghrib after full sunset (common practice)
    const out = {};
    PRAYER_NAMES.forEach((n, i) => {
      const h = t[i] + adj; if (!isFinite(h)) { out[n] = ""; return; }
      let mins = Math.round(h * 60) + safety[i]; mins = ((mins % 1440) + 1440) % 1440;
      out[n] = pad(Math.floor(mins / 60)) + ":" + pad(mins % 60);
    });
    return out;
  }

  /* ================= v6 Search: deterministic "semantic-ish" search over everything =================
     Tokenise → light English stemming → synonym groups → typo tolerance (Damerau-Levenshtein ≤ 1 for words over
     4 letters) → ranking by field weight, open status, due-soon, priority and recency. Filters in plain words or
     operators: overdue, today, tomorrow, this week, done/open, high priority/urgent/p1..p4/!1..!4, #category, +Project,
     tasks:/notes:/goals:/projects:/plans:. An inverted index is built once per data change (dataRev). */
  const SYN_GROUPS = [
    ["doctor", "hospital", "clinic", "health", "medical", "medicine", "checkup", "lab", "dentist", "physician", "test", "pharmacy"],
    ["money", "finance", "bill", "pay", "payment", "bank", "salary", "invoice", "budget", "tax", "fee", "rent", "cash"],
    ["pray", "prayer", "salah", "salat", "namaz", "deen", "quran", "mosque", "masjid", "dua", "jummah", "islam", "zikr"],
    ["meeting", "call", "meet", "sync", "standup", "appointment", "phone", "zoom", "interview"],
    ["buy", "purchase", "shopping", "shop", "order", "grocery", "market", "store"],
    ["study", "learn", "learning", "read", "course", "book", "class", "lesson", "chapter"],
    ["family", "abba", "amma", "mother", "father", "mom", "dad", "wife", "kid", "parent", "brother", "sister"],
    ["work", "office", "job", "client", "vendor", "procurement", "rfq", "quote", "quotation", "supplier", "tender"],
    ["exercise", "gym", "workout", "run", "walk", "fitness", "sport"],
    ["travel", "trip", "train", "flight", "ticket", "bus", "journey", "rail"],
    ["email", "mail", "gmail", "inbox", "reply", "message"],
    ["fix", "repair", "maintenance", "service"]
  ];
  // Light stemmer: plural, -ing, -ed, -ly; double consonants (running → run). Same rules for index and query.
  function stem(w) {
    if (w.length <= 3 || /\d/.test(w)) return w;
    let x = w.replace(/'s$/, "");
    if (/ies$/.test(x) && x.length > 4) x = x.slice(0, -3) + "y";
    else if (/sses$/.test(x)) x = x.slice(0, -2);
    else if (/[^su]s$/.test(x) && x.length > 3) x = x.slice(0, -1);
    if (/ing$/.test(x) && x.length > 5) { x = x.slice(0, -3); if (/([b-df-hj-np-tv-z])\1$/.test(x) && !/(ll|ss|zz)$/.test(x)) x = x.slice(0, -1); }
    else if (/ed$/.test(x) && x.length > 4 && !/eed$/.test(x)) { x = x.slice(0, -2); if (/([b-df-hj-np-tv-z])\1$/.test(x) && !/(ll|ss|zz)$/.test(x)) x = x.slice(0, -1); }
    else if (/ly$/.test(x) && x.length > 5) x = x.slice(0, -2);
    return x;
  }
  const TOKEN_RE = /[\p{L}\p{N}]+/gu;
  function tokens(text) { const m = String(text || "").toLowerCase().match(TOKEN_RE); return m || []; }
  const SYN = new Map();
  SYN_GROUPS.forEach((g, i) => g.forEach((w) => { const k = stem(w); if (!SYN.has(k)) SYN.set(k, i); }));
  // Damerau-Levenshtein (optimal string alignment) distance, early exit above 1.
  function dl1(a, b) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return 2;
    let prev2 = null, prev = new Array(lb + 1), cur;
    for (let j = 0; j <= lb; j++) prev[j] = j;
    for (let i = 1; i <= la; i++) {
      cur = new Array(lb + 1); cur[0] = i; let rowMin = cur[0];
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > 1) return 2;
      prev2 = prev; prev = cur;
    }
    return prev[lb];
  }
  const S_TYPES = ["task", "note", "goal", "project", "bill", "plan"];
  const S_LABEL = { task: "Tasks", note: "Notes", goal: "Goals", project: "Projects", bill: "Payments", plan: "Plan reviews" };
  const PLAN_FIELD_LABEL = { intention: "Intention", wins: "Wins", lessons: "Lessons", grat: "Gratitude", focus: "Focus", well: "Went well", improve: "Improve", next: "Next", theme: "Theme" };
  let sIdx = null;
  function planTitle(k) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(k)) return "Day · " + fmtD(k, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    if (/-W\d{2}$/.test(k)) return "Week " + k.slice(6) + " · " + k.slice(0, 4);
    if (/^\d{4}-\d{2}$/.test(k)) return "Month · " + fmtD(k + "-01", { month: "long", year: "numeric" });
    return "Year · " + k;
  }
  function buildIndex() {
    const docs = [], post = new Map();
    const add = (doc, fields) => {
      const di = docs.length; docs.push(doc);
      fields.forEach(([w, text]) => {
        if (!text) return;
        const toks = tokens(text);
        for (let i = 0; i < toks.length; i++) {
          const k = stem(toks[i]);
          let p = post.get(k); if (!p) { p = new Map(); post.set(k, p); }
          if ((p.get(di) || 0) < w) p.set(di, w);
          if (k !== toks[i] && toks[i].length > 4) { // keep the surface word too (better typo matching: "meetng" → "meeting")
            let q = post.get(toks[i]); if (!q) { q = new Map(); post.set(toks[i], q); }
            if ((q.get(di) || 0) < w) q.set(di, w);
          }
        }
      });
    };
    const gName = new Map(state.goals.map((g) => [g.id, g.title])), pName = new Map(state.projects.map((p) => [p.id, p.name]));
    const addTask = (t, bin) => add({ type: "task", id: t.id, title: t.title, t, bin }, [[3, t.title], [2, t.tag + " " + (pName.get(t.project) || "") + " " + (gName.get(t.goal) || "") + " " + PRI_LABEL[t.pri] + (t.verb && VERB[t.verb] ? " " + VERB[t.verb].label.replace(/^To /, "") + (FOLLOWUPS[t.verb] ? " follow-up followup" : "") : "")], [1.5, t.subs.map((x) => x.t).join(" ")], [1, t.notes]]);
    const addNote = (n, bin) => add({ type: "note", id: n.id, title: n.title || n.body.split("\n")[0].slice(0, 60) || (n.imgs && n.imgs.length ? "Image note" : "Untitled note"), n, bin }, [[3, n.title], [2, n.label + (n.imgs && n.imgs.length ? " image photo picture" : "")], [1, n.body]]);
    const addGoal = (g, bin) => add({ type: "goal", id: g.id, title: g.title, g, bin }, [[3, g.title], [2, g.cat + " " + g.unit], [1, g.why]]);
    const addProj = (p, bin) => add({ type: "project", id: p.id, title: p.name, p, bin }, [[3, p.name], [2, p.cat], [1.5, p.ms.map((m) => m.t).join(" ")]]);
    const addBill = (b, bin) => add({ type: "bill", id: b.id, title: b.name, b, bin }, [[3, b.name], [2, BILL_CAT_LABEL[b.cat] + " " + b.method + " payment bill renewal " + b.rec], [1, b.notes || ""]]);
    const ADD = { task: addTask, note: addNote, goal: addGoal, project: addProj, bill: addBill };
    state.tasks.forEach((t) => addTask(t, "")); state.notes.forEach((n) => addNote(n, "")); state.goals.forEach((g) => addGoal(g, "")); state.projects.forEach((p) => addProj(p, "")); state.bills.forEach((b) => addBill(b, ""));
    state.archive.forEach((e) => ADD[e.kind](e.item, "archive")); state.trash.forEach((e) => ADD[e.kind](e.item, "trash"));
    Object.keys(state.plans).forEach((k) => {
      const pl = state.plans[k], txt = PLAN_TEXT.map((f) => pl[f] || "").join(" \n ") + " " + (pl.top || []).map((x) => x.t || "").join(" ") + " " + (pl.outcomes || []).map((x) => x.t || "").join(" ");
      add({ type: "plan", id: k, title: planTitle(k), pl }, [[1, txt], [1.5, PLAN_TEXT.filter((f) => pl[f]).map((f) => PLAN_FIELD_LABEL[f]).join(" ")]]);
    });
    const vocab = Array.from(post.keys()).sort();
    sIdx = { rev: dataRev, docs, post, vocab, byLen: null, built: Date.now() };
    return sIdx;
  }
  function getIndex() { return sIdx && sIdx.rev === dataRev && sIdx.weekStart === settings.weekStart ? sIdx : (buildIndex(), sIdx.weekStart = settings.weekStart, sIdx); }
  function searchIndexInfo() { const x = getIndex(); return { docs: x.docs.length, terms: x.vocab.length, rev: x.rev }; }
  // Expand one query word into index terms with a match quality.
  function expandTerm(w, isLast, ix) {
    const out = new Map(), st = stem(w);
    const put = (k, q) => { if (ix.post.has(k) && (out.get(k) || 0) < q) out.set(k, q); };
    put(st, 1); put(w, 1);
    if (SYN.has(st)) { const g = SYN.get(st); SYN_GROUPS[g].forEach((x) => put(stem(x), 0.7)); }
    if (isLast && w.length >= 2) {
      // prefix match for as-you-type (binary search into the sorted vocabulary)
      let lo = 0, hi = ix.vocab.length;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (ix.vocab[mid] < w) lo = mid + 1; else hi = mid; }
      for (let i = lo, n = 0; i < ix.vocab.length && ix.vocab[i].startsWith(w) && n < 60; i++, n++) put(ix.vocab[i], 0.85);
    }
    if (st.length > 4 || w.length > 4) {
      if (!ix.byLen) { ix.byLen = new Map(); ix.vocab.forEach((v) => { const l = v.length; if (!ix.byLen.has(l)) ix.byLen.set(l, []); ix.byLen.get(l).push(v); }); }
      [w, st].forEach((q) => {
        if (q.length <= 4) return;
        for (let l = q.length - 1; l <= q.length + 1; l++) (ix.byLen.get(l) || []).forEach((v) => { if (!out.has(v) && dl1(q, v) <= 1) put(v, 0.6); });
      });
    }
    return out;
  }
  const PRI_WORDS = { urgent: "p1", p1: "p1", p2: "p2", p3: "p3", p4: "p4" };
  // Pull filters out of the query; what remains are search words.
  function parseSearch(q) {
    const f = { types: null, status: "", when: "", pri: null, tag: "", project: "", words: [], bin: "", verb: "" };
    let s = " " + String(q || "").toLowerCase().replace(/\s+/g, " ") + " ";
    const cut = (re, fn) => { s = s.replace(re, (...m) => { fn(m); return " "; }); };
    cut(/\s(tasks?|notes?|goals?|projects?|plans?|reviews?|payments?|bills?):/g, (m) => { const k = m[1].replace(/s$/, "").replace("review", "plan").replace("payment", "bill"); (f.types = f.types || []).push(k); });
    // v7: Archive / Trash are searched only when asked: "archived", "is:archived", "in:archive", "in:trash", "is:trashed".
    cut(/\s(?:is:|in:)?archived?(?=\s)/g, () => { f.bin = "archive"; });
    cut(/\s(?:in:trash|is:trashed|is:deleted)(?=\s)/g, () => { f.bin = "trash"; });
    cut(/\s(?:is:)?follow[\s-]?ups?(?=\s)/g, () => { f.verb = "followup"; });
    cut(/\s#([\p{L}]+)(?=\s)/gu, (m) => { const c = catFromToken(m[1]); if (c) f.tag = c; });
    cut(/\s\+([\p{L}\p{N}][\w\u0980-\u09ff-]*)(?=\s)/gu, (m) => { const p = projectFromToken(m[1]); f.project = p ? p.id : "none"; });
    cut(/\s(?:high|top)\s+priority(?=\s)/g, () => { f.pri = ["p1", "p2"]; });
    cut(/\slow\s+priority(?=\s)/g, () => { f.pri = ["p4"]; });
    cut(/\s!([1-4])(?=\s)/g, (m) => { f.pri = ["p" + m[1]]; });
    cut(/\s(urgent|p[1-4])(?=\s)/g, (m) => { f.pri = [PRI_WORDS[m[1]]]; });
    cut(/\s(?:is:)?overdue(?=\s)/g, () => { f.when = "overdue"; });
    cut(/\s(?:due\s+)?this\s+week(?=\s)/g, () => { f.when = "week"; });
    cut(/\s(?:due\s+)?today(?=\s)/g, () => { f.when = "today"; });
    cut(/\s(?:due\s+)?tomorrow(?=\s)/g, () => { f.when = "tomorrow"; });
    cut(/\s(?:is:)?(done|completed|finished)(?=\s)/g, () => { f.status = "done"; });
    cut(/\s(?:is:)?(open|pending|todo)(?=\s)/g, () => { f.status = "open"; });
    f.words = tokens(s);
    if ((f.when || f.status || f.pri || f.project || f.verb) && !f.types) f.types = ["task"];
    return f;
  }
  function passFilters(doc, f, T) {
    if ((doc.bin || "") !== f.bin) return false;
    if (f.types && f.types.indexOf(doc.type) < 0) return false;
    if (f.verb && !(doc.type === "task" && FOLLOWUPS[doc.t.verb])) return false;
    if (doc.type === "task") {
      const t = doc.t;
      if (f.status === "done" && !t.done) return false;
      if (f.status === "open" && t.done) return false;
      if (f.when) {
        if (t.done && f.status !== "done") return false;
        if (f.when === "overdue" && !(t.due && t.due < T)) return false;
        if (f.when === "today" && t.due !== T) return false;
        if (f.when === "tomorrow" && t.due !== addDays(T, 1)) return false;
        if (f.when === "week") { const ws = weekStartIso(T); if (!(t.due && t.due >= ws && t.due <= addDays(ws, 6))) return false; }
      }
      if (f.pri && f.pri.indexOf(t.pri) < 0) return false;
      if (f.tag && t.tag !== f.tag) return false;
      if (f.project && t.project !== f.project) return false;
    } else {
      if (f.tag && (doc.type === "goal" ? doc.g.cat : doc.type === "project" ? doc.p.cat : "") !== f.tag) return false;
    }
    return true;
  }
  function boost(doc, T, now) {
    let b = 0;
    if (doc.type === "task") {
      const t = doc.t;
      if (!t.done) {
        b += 1;
        if (t.due) { if (t.due < T) b += 1.2; else if (t.due === T) b += 1; else if (t.due <= addDays(T, 7)) b += 0.5; }
        b += t.pri === "p1" ? 0.8 : t.pri === "p2" ? 0.4 : 0;
        if (t.focus) b += 0.3;
      } else b -= 0.6;
      const ts = t.done ? t.doneAt : t.mod || t.created;
      if (ts && now - ts < 7 * DAY) b += 0.3;
    } else if (doc.type === "note") { if (now - doc.n.updated < 7 * DAY) b += 0.4; if (doc.n.pinned) b += 0.3; }
    else if (doc.type === "goal") { if (doc.g.status === "active") b += 0.5; }
    else if (doc.type === "project") { if (doc.p.status !== "done") b += 0.5; }
    else if (doc.type === "bill") { const st = billStatus(doc.b, T); b += st === "overdue" ? 1.2 : st === "soon" ? 0.8 : st === "paid" ? -0.4 : 0.3; }
    return b;
  }
  /** Run a search. Returns [{type, id, title, score, terms, doc}] sorted by type order then score. */
  function searchRun(q, opt) {
    opt = opt || {};
    const ix = getIndex(), f = parseSearch(q), T = todayIso(), now = nowMs();
    if (opt.types) f.types = f.types ? f.types.filter((x) => opt.types.indexOf(x) > -1) : opt.types.slice();
    if (!f.words.length && !(f.when || f.status || f.pri || f.tag || f.project || f.types || f.bin || f.verb)) return [];
    // Every word must match (AND). If nothing matches all words, fall back to the best partial matches.
    let scores = null; const matched = new Set(), hits = new Map(), sums = new Map();
    f.words.forEach((w, wi) => {
      const ex = expandTerm(w, wi === f.words.length - 1, ix), sc = new Map();
      ex.forEach((qual, term) => { matched.add(term); ix.post.get(term).forEach((wt, di) => { const v = wt * qual; if ((sc.get(di) || 0) < v) sc.set(di, v); }); });
      sc.forEach((v, di) => { hits.set(di, (hits.get(di) || 0) + 1); sums.set(di, (sums.get(di) || 0) + v); });
    });
    let partial = false;
    if (f.words.length) {
      scores = new Map(); hits.forEach((n, di) => { if (n === f.words.length) scores.set(di, sums.get(di)); });
      if (!scores.size && f.words.length > 1) { partial = true; hits.forEach((n, di) => scores.set(di, sums.get(di) + n * 2)); }
    }
    const res = [];
    if (scores) scores.forEach((v, di) => { const doc = ix.docs[di]; if (passFilters(doc, f, T)) res.push({ type: doc.type, id: doc.id, title: doc.title, score: v + boost(doc, T, now), doc, partial }); });
    else ix.docs.forEach((doc) => { if (passFilters(doc, f, T)) res.push({ type: doc.type, id: doc.id, title: doc.title, score: boost(doc, T, now), doc }); });
    // Filter-only lists (e.g. "overdue") read best by date.
    const byDate = !f.words.length;
    res.sort((a, b) => S_TYPES.indexOf(a.type) - S_TYPES.indexOf(b.type) || (byDate && a.type === "task" ? ((a.doc.t.due || "9999") + (a.doc.t.time || "99")).localeCompare((b.doc.t.due || "9999") + (b.doc.t.time || "99")) || rank[a.doc.t.pri] - rank[b.doc.t.pri] : b.score - a.score || String(a.title).localeCompare(String(b.title))));
    const terms = Array.from(matched);
    res.forEach((r) => { r.terms = terms; });
    return opt.limit ? res.slice(0, opt.limit) : res;
  }
  // Wrap words of `text` whose stem (or prefix) matches a matched term in <mark>. Text is escaped.
  function highlight(text, terms) {
    if (!terms || !terms.length) return esc(text);
    const set = new Set(terms);
    return String(text).replace(/[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu, (tok) => {
      if (!/[\p{L}\p{N}]/u.test(tok)) return esc(tok);
      const lw = tok.toLowerCase(), st = stem(lw);
      return set.has(st) || set.has(lw) ? "<mark>" + esc(tok) + "</mark>" : esc(tok);
    });
  }
  function snippet(text, terms, len) {
    len = len || 90; text = String(text || "").replace(/^\s*- \[[ xX]\] ?/gm, "").replace(/\s+/g, " ").trim(); if (!text) return "";
    const set = new Set(terms || []); let at = -1;
    const re = /[\p{L}\p{N}]+/gu; let m;
    while ((m = re.exec(text))) { const lw = m[0].toLowerCase(); if (set.has(stem(lw)) || set.has(lw)) { at = m.index; break; } }
    if (at < 0) return text.length > len ? text.slice(0, len) + "…" : text;
    let start = Math.max(0, at - 30);
    if (start > 0) { const sp = text.indexOf(" ", start); if (sp > -1 && sp < at) start = sp + 1; } // start on a word
    const out = text.slice(start, start + len);
    return (start ? "…" : "") + out + (start + len < text.length ? "…" : "");
  }

  /* ---- Search UI: full-screen overlay; opened from the Today bar, any header icon, "/" or Ctrl/⌘ K ---- */
  let srT = 0, srActive = -1, srResults = [], srShowAll = {};
  const S_HINTS = ["overdue", "today", "this week", "high priority", "follow-ups", "#work", "+", "notes:", "payments:", "archived", "in:trash"];
  function openSearch(prefill) {
    const inp = $("srInput");
    inp.value = prefill || ""; srShowAll = {};
    openOverlay($("searchSheet"), inp);
    try { inp.focus({ preventScroll: true }); } catch (e) {}
    getIndex(); // warm the index while the user starts typing
    renderSearch();
  }
  function srItemHTML(r, i) {
    const d = r.doc, T = todayIso();
    let sub = "", icon = "";
    if (r.type === "task") {
      const t = d.t, bits = [];
      if (t.done) bits.push("✓ Done"); else if (t.due) bits.push((isLate(t, T) ? "Overdue · " : "") + fmtWhen(t, T));
      bits.push(t.tag); const pj = findProject(t.project); if (pj) bits.push("📁 " + pj.name);
      sub = esc(bits.join(" · ")) + (t.pri !== "p3" ? ' <span class="x-pflag x-pflag--' + t.pri + '">' + t.pri.toUpperCase() + "</span>" : "");
      const sn = snippet(t.notes || t.subs.map((x) => x.t).join(" · "), r.terms, 80);
      if (sn && r.terms.length) sub += '<span class="x-sr__snip">' + highlight(sn, r.terms) + "</span>";
      icon = t.done ? "✓" : "○";
    } else if (r.type === "note") { sub = highlight(snippet(d.n.body, r.terms, 90), r.terms); icon = "📝"; }
    else if (r.type === "goal") { sub = esc(goalProgress(d.g).label + " · " + (d.g.status === "active" ? hzLabel(d.g) : d.g.status)); icon = "🎯"; }
    else if (r.type === "project") { const p = projProgress(d.p); sub = esc(P_STATUS_LABEL[d.p.status] + " · " + p.done + "/" + p.total + " done"); icon = "📁"; }
    else if (r.type === "bill") { const b = d.b, st = billStatus(b, T); sub = esc(fmtMoney(b.amount, b.cur) + " · " + (st === "paid" ? "Paid" : B_STATUS_LABEL[st] + " · due " + fmtDue(b.due, T)) + " · " + BILL_REC_LABEL[b.rec].replace("N", b.every)); icon = "💳"; }
    else { const pl = d.pl, f = PLAN_TEXT.find((x) => pl[x]); sub = f ? esc(PLAN_FIELD_LABEL[f] + ": ") + highlight(snippet(pl[f], r.terms, 80), r.terms) : ""; icon = "🗓"; }
    if (d.bin) sub = '<span class="x-badge">' + (d.bin === "trash" ? "In Trash" : "Archived") + "</span> " + sub;
    return '<li class="x-sr__it" role="option" id="sr-' + i + '" data-i="' + i + '" aria-selected="' + (i === srActive) + '"><span class="x-sr__ic" aria-hidden="true">' + icon + '</span><span class="x-sr__tx"><b>' + highlight(r.title, r.terms) + "</b><small>" + sub + "</small></span></li>";
  }
  function renderSearch() {
    const q = $("srInput").value, wrap = $("srResults");
    const t0 = (window.performance && performance.now) ? performance.now() : 0;
    if (!q.trim()) {
      srResults = []; srActive = -1;
      wrap.innerHTML = '<div role="listbox" id="srList" aria-label="Results" hidden></div><p class="x-hint">Search tasks, steps, notes, goals, projects, payments and plan reviews. Try a filter:</p><div class="x-sr__hints">' + S_HINTS.map((h) => '<button type="button" class="x-chip" data-hint="' + esc(h) + '">' + esc(h) + "</button>").join("") + '</div><p class="x-hint">Finds related words too: “doctor” also finds clinic and hospital, “pay” finds bills. Small typos are fine.</p>';
      $("srInput").removeAttribute("aria-activedescendant");
      return;
    }
    srResults = searchRun(q);
    const groups = {}; srResults.forEach((r) => { (groups[r.type] = groups[r.type] || []).push(r); });
    let html = "", i = 0; const flat = [];
    S_TYPES.forEach((ty) => {
      const list = groups[ty]; if (!list) return;
      const cap = srShowAll[ty] ? list.length : 8, shown = list.slice(0, cap);
      html += '<div class="x-sr__grp" role="group" aria-label="' + S_LABEL[ty] + ", " + list.length + '"><h3 aria-hidden="true">' + S_LABEL[ty] + ' <span class="n">' + list.length + '</span></h3><ul class="x-sr__list" role="presentation">' + shown.map((r) => { flat.push(r); return srItemHTML(r, i++); }).join("") +
        (list.length > cap ? '<li class="x-sr__more" role="option" aria-selected="false" id="sr-more-' + ty + '" data-srmore="' + ty + '">Show all ' + list.length + " " + S_LABEL[ty].toLowerCase() + "</li>" : "") + "</ul></div>";
    });
    html = '<div role="listbox" id="srList" aria-label="Results">' + html + "</div>";
    srResults = flat;
    if (srActive >= flat.length) srActive = flat.length - 1;
    if (flat.length && flat[0].partial) html = '<p class="x-hint">No result has every word, so here are the closest matches.</p>' + html;
    wrap.innerHTML = flat.length ? html : '<div class="x-empty"><b>No matches</b>Try fewer words, or a filter like “overdue” or “#work”.</div><div role="listbox" id="srList" aria-label="Results"></div>';
    $("srCount").textContent = flat.length ? flat.length + (flat.length === 1 ? " result" : " results") : "";
    if (t0) searchRun.lastMs = performance.now() - t0;
  }
  function srMove(n) {
    if (!srResults.length) return;
    srActive = Math.max(0, Math.min(srResults.length - 1, srActive + n));
    $$("#srResults [role=option]").forEach((el) => el.setAttribute("aria-selected", +el.dataset.i === srActive));
    const el = $("sr-" + srActive); if (el) { $("srInput").setAttribute("aria-activedescendant", el.id); try { el.scrollIntoView({ block: "nearest" }); } catch (e) {} }
  }
  function srOpen(i) {
    const r = srResults[i]; if (!r) return;
    if (r.doc.bin) { closeOverlay($("searchSheet"), false); openBin(r.doc.bin, r.title); return; }
    if (r.type === "bill") { const b = findBill(r.id); if (b) openBillSheet(b); return; }
    if (r.type === "task") { const t = findTask(r.id); if (t) openTaskSheet(t); }
    else if (r.type === "note") { const n = state.notes.find((x) => x.id === r.id); if (n) openEditor(n); }
    else if (r.type === "goal") { const g = findGoal(r.id); if (g) openGoalSheet(g); }
    else if (r.type === "project") { const p = findProject(r.id); if (p) openProjSheet(p); }
    else {
      const k = r.id, view = /^\d{4}-\d{2}-\d{2}$/.test(k) ? "day" : /-W/.test(k) ? "week" : /^\d{4}-\d{2}$/.test(k) ? "month" : "year";
      let d = view === "day" ? k : view === "month" ? k + "-01" : view === "year" ? k + "-06-01" : todayIso();
      if (view === "week") { // first day of that week key
        const y = +k.slice(0, 4), wn = +k.slice(6); let c = weekStartIso(y + "-01-04");
        for (let g = 0; g < 60 && weekKey(c) !== k; g++) c = addDays(c, weekKey(c) < k ? 7 : -7);
        d = c;
      }
      closeOverlay($("searchSheet"), false); openPlanner(view, d);
    }
  }
  $("srInput").addEventListener("input", () => { clearTimeout(srT); srActive = -1; srT = setTimeout(renderSearch, 80); });
  $("srInput").addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); if (srT) { clearTimeout(srT); srT = 0; renderSearch(); } srMove(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); srMove(-1); }
    else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); if (srT) { clearTimeout(srT); srT = 0; renderSearch(); } srOpen(srActive < 0 ? 0 : srActive); }
  });
  $("srResults").addEventListener("click", (e) => {
    const h = e.target.closest("[data-hint]"); if (h) { const inp = $("srInput"); inp.value = (inp.value.trim() ? inp.value.trim() + " " : "") + h.dataset.hint + (h.dataset.hint === "+" ? "" : " "); inp.focus(); renderSearch(); return; }
    const m = e.target.closest("[data-srmore]"); if (m) { srShowAll[m.dataset.srmore] = true; renderSearch(); return; }
    const it = e.target.closest("[data-i]"); if (it) { srActive = +it.dataset.i; srOpen(srActive); }
  });
  $("srClose").onclick = () => closeOverlay($("searchSheet"), false);
  $("srClear").onclick = () => { $("srInput").value = ""; renderSearch(); $("srInput").focus(); };
  document.addEventListener("click", (e) => { const b = e.target.closest(".js-search"); if (b) { e.preventDefault(); openSearch(""); } });

  /* ================= v6 Smart insights (deterministic rules, no AI) =================
     Every rule is a pure function of (state, settings, now). Today shows at most 3: urgent ones (score ≥ 80)
     always, the rest rotate every 3 hours. A card can be dismissed for the day. */
  const INS_URGENT = 80;
  function daysBetween(a, b) { return Math.round((fromIso(b) - fromIso(a)) / DAY); }
  function fmtHour(h) { return (h % 12 || 12) + (h < 12 ? " am" : " pm"); }
  const WD_NAME = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const INSIGHT_RULES = {
    overdue(now, T) {
      const over = state.tasks.filter((t) => !t.done && t.due && t.due < T);
      if (!over.length) return null;
      const oldest = over.reduce((a, b) => (b.due < a.due ? b : a));
      const age = daysBetween(oldest.due, T);
      return { id: "overdue", icon: "⏰", score: 90, tone: "late",
        title: over.length + (over.length === 1 ? " overdue task" : " overdue tasks"),
        sub: "Oldest: “" + oldest.title + "”, " + age + (age === 1 ? " day" : " days") + " late.",
        action: { label: "Move all to today", act: "reschedule-overdue" } };
    },
    streakRisk(now, T) {
      if (now.getHours() < 20) return null;
      if (dayTotal(T) > 0) return null;
      const sk = streak(T); if (!sk) return null;
      const open = openToday(T).length;
      return { id: "streak", icon: "🔥", score: 95, tone: "warn",
        title: "Your " + sk + "-day streak ends at midnight",
        sub: open ? "Finish one of today's " + open + (open === 1 ? " task" : " tasks") + " to keep it." : "Finish any small task to keep it going.",
        action: { label: "Show today", act: "show-today" } };
    },
    overload(now, T) {
      const due = state.tasks.filter((t) => !t.done && t.due === T).length;
      // Typical day: median completions on active days over the last 28 days (at least 5 active days).
      const counts = [];
      for (let i = 1; i <= 28; i++) { const n = dayTotal(addDays(T, -i)); if (n) counts.push(n); }
      if (counts.length < 5) return null;
      counts.sort((a, b) => a - b);
      const typical = counts[Math.floor(counts.length / 2)];
      if (due < 6 || due < typical * 1.5) return null;
      return { id: "overload", icon: "⚖️", score: 80, tone: "warn",
        title: due + " tasks due today; you usually finish " + typical,
        sub: "Move the Normal and Low ones to tomorrow and protect your Top 3.",
        action: { label: "Move P3/P4 to tomorrow", act: "move-low" } };
    },
    projectRisk(now, T) {
      let best = null;
      state.projects.forEach((p) => {
        if (p.status === "done" || p.status === "hold" || !p.due) return;
        const pr = projProgress(p), left = pr.total - pr.done; if (left <= 0) return;
        const days = daysBetween(T, p.due);
        let sc = 0, sub = "";
        if (days < 0) { sc = 85; sub = left + " left and the deadline passed " + -days + (days === -1 ? " day" : " days") + " ago."; }
        else if (left > Math.max(days, 0) + 1 || (days <= 2 && left > 1)) { sc = 75; sub = left + " left, " + (days === 0 ? "due today" : days + (days === 1 ? " day" : " days") + " to go") + "."; }
        if (sc && (!best || sc > best.score || (sc === best.score && p.due < best.due))) best = { score: sc, sub, p, due: p.due };
      });
      if (!best) return null;
      return { id: "project:" + best.p.id, icon: "📁", score: best.score, tone: "warn", title: best.p.name + " is at risk", sub: best.sub, action: { label: "Open project", act: "open-project:" + best.p.id } };
    },
    goalPace(now, T) {
      let best = null;
      state.goals.forEach((g) => {
        if (g.status !== "active" || !g.due) return;
        const p = goalProgress(g); if (!p.total) return;
        const start = iso(new Date(g.created)), span = daysBetween(start, g.due), gone = daysBetween(start, T);
        if (span <= 0 || gone < 3) return;
        const expect = Math.min(1, Math.max(0, gone / span)), behind = expect - p.pct;
        const want = Math.ceil(expect * p.total - 1e-9);
        if (behind > 0.15) { const c = { score: 60 + Math.round(behind * 10), g, title: g.title + " is behind pace", sub: numFmt(p.done) + " of " + numFmt(p.total) + " so far; about " + numFmt(want) + " by today keeps you on track." }; if (!best || c.score > best.score) best = c; }
        else if (!best && p.pct > 0) best = { score: 15, g, title: g.title + " is on track", sub: pctStr(p.pct) + " done with " + daysBetween(T, g.due) + " days to go. Keep going." };
      });
      if (!best) return null;
      return { id: "goal:" + best.g.id, icon: "🎯", score: best.score, tone: best.score >= 60 ? "warn" : "good", title: best.title, sub: best.sub, action: { label: "Open goal", act: "open-goal:" + best.g.id } };
    },
    neglected(now, T) {
      // A category you use (completed something in it in the last 60 days) with nothing completed for 7+ days.
      const last = {};
      for (let i = 0; i < 60; i++) { const d = addDays(T, -i), o = state.log[d]; if (!o) continue; Object.keys(o).forEach((c) => { if (!(c in last)) last[c] = i; }); }
      const cand = CATS.filter((c) => c !== "Misc" && c in last && last[c] >= 7).sort((a, b) => (b === "Deen") - (a === "Deen") || last[b] - last[a]);
      if (!cand.length) return null;
      const c = cand[0], n = last[c];
      return { id: "neglect:" + c, icon: c === "Deen" ? "🕌" : "🌱", score: c === "Deen" ? 45 : 35, tone: "info",
        title: "No " + c + " tasks done " + (n < 14 ? "this week" : "in " + n + " days"),
        sub: c === "Deen" ? "A small one counts: a page of Qur'an, or dhikr after Asr." : "Add one small " + c.toLowerCase() + " task to keep balance.",
        action: { label: "Add " + c + " task", act: "add-cat:" + c } };
    },
    weeklyReview(now, T) {
      // The last day of your week (Friday when weeks start on Saturday).
      const lastDay = (settings.weekStart + 6) % 7;
      if (now.getDay() !== lastDay) return null;
      const p = state.plans[weekKey(T)] || {};
      if (p.wins || p.well || p.next) return null;
      return { id: "review", icon: "🗓", score: 50, tone: "info", title: "It's " + WD_NAME[lastDay] + ": time for your weekly review", sub: "Five minutes: wins, loose ends, and next week's focus.", action: { label: "Start review", act: "review" } };
    },
    bestTime(now, T) {
      const end = now.getTime(), since = end - 60 * DAY, wd = new Array(7).fill(0), hr = new Array(24).fill(0); let n = 0;
      state.tasks.forEach((t) => { if (t.done && t.doneAt && t.doneAt >= since && t.doneAt <= end) { const d = new Date(t.doneAt); wd[d.getDay()]++; hr[d.getHours()]++; n++; } });
      if (n < 10) return null;
      let bw = 0; wd.forEach((v, i) => { if (v > wd[bw]) bw = i; });
      // Peak hour, widened to a 2-hour window towards the busier neighbour (ties go later).
      let ph = 0; hr.forEach((v, h) => { if (v > hr[ph]) ph = h; });
      const bh = hr[(ph + 23) % 24] > hr[(ph + 1) % 24] ? (ph + 23) % 24 : ph;
      return { id: "besttime", icon: "📈", score: 20, tone: "info", title: "You get most done on " + WD_NAME[bw] + "s, " + fmtHour(bh) + "–" + fmtHour((bh + 2) % 24),
        sub: "Put your hardest task in that window this week.", action: { label: "Plan week", act: "plan-week" } };
    },
    trend(now, T) {
      const ws = weekStartIso(T), elapsed = daysBetween(ws, T) + 1;
      let cur = 0, prev = 0;
      for (let i = 0; i < elapsed; i++) { cur += dayTotal(addDays(ws, i)); prev += dayTotal(addDays(ws, i - 7)); }
      if (!cur && !prev) return null;
      const diff = cur - prev;
      return { id: "trend", icon: diff >= 0 ? "📊" : "📉", score: 10, tone: diff >= 0 ? "good" : "info",
        title: cur + " done this week " + (diff > 0 ? "· up " + diff : diff < 0 ? "· down " + -diff : "· same") + " on last week",
        sub: "Compared with the same " + elapsed + (elapsed === 1 ? " day" : " days") + " of last week.", action: { label: "Plan week", act: "plan-week" } };
    }
  };
  // v7: payments overdue (urgent) or due within their reminder window.
  INSIGHT_RULES.bills = function (now, T) {
    const late = state.bills.filter((b) => billStatus(b, T) === "overdue").sort((a, b) => a.due.localeCompare(b.due));
    if (late.length) { const b = late[0]; return { id: "bills-late", icon: "💳", score: 88, tone: "late", title: late.length === 1 ? b.name + " is overdue" : late.length + " payments overdue", sub: fmtMoney(b.amount, b.cur) + " was due " + fmtDue(b.due, T) + ".", action: late.length === 1 ? { label: "Mark paid", act: "pay-bill:" + b.id } : { label: "Open payments", act: "show-bills" } }; }
    const soon = state.bills.filter((b) => billStatus(b, T) === "soon").sort((a, b) => a.due.localeCompare(b.due));
    if (!soon.length) return null;
    const b = soon[0];
    return { id: "bills-soon", icon: "💳", score: 70, tone: "warn", title: b.name + " " + fmtMoney(b.amount, b.cur) + " due " + relDays(b.due, T), sub: soon.length > 1 ? "+" + (soon.length - 1) + " more due soon." : (b.auto ? "Auto-renews; check the balance." : BILL_REC_LABEL[b.rec].replace("N", b.every) + (b.method ? " · " + b.method : "") + "."), action: { label: "Mark paid", act: "pay-bill:" + b.id } };
  };
  /* ================= 14.5 Smart suggestions, revamped =================
     User: "should work as reminder, thought provoking to take action, useful to follow and improve my day to day efficiency".
     Each rule names one concrete next step about a real task, asks a short question, and offers a one-tap action. */
  const insOpen = () => state.tasks.filter((t) => !t.done);
  const insAgeDays = (t, T) => t.created ? daysBetween(iso(new Date(t.created)), T) : 0;
  const insMin = (hm) => { const p = String(hm || "").split(":"); return +p[0] * 60 + +(p[1] || 0); };
  // A timed task coming up in the next 90 minutes: a real reminder.
  INSIGHT_RULES.soon = function (now, T) {
    const n = now.getHours() * 60 + now.getMinutes();
    const t = insOpen().filter((x) => x.due === T && x.time && insMin(x.time) >= n && insMin(x.time) - n <= 90).sort((a, b) => insMin(a.time) - insMin(b.time))[0];
    if (!t) return null;
    const m = insMin(t.time) - n;
    return { id: "soon:" + t.id, icon: "⏰", score: 92, tone: "warn", title: t.title + (m <= 1 ? " now" : " in " + (m >= 60 ? Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : "") : m + " min")).trimEnd(),
      sub: "At " + fmtTime(t.time) + ". Anything to prepare first?", action: { label: "Open", act: "open-task:" + t.id } };
  };
  // Morning with no Top 3 yet: decide before the day decides for you.
  INSIGHT_RULES.top3 = function (now, T) {
    const h = now.getHours(); if (h < 5 || h >= 13) return null;
    const today = insOpen().filter((t) => t.due && t.due <= T);
    if (!today.length || state.tasks.some((t) => t.focus && !t.done)) return null;
    return { id: "top3", icon: "⭐", score: 84, tone: "info", title: "Which 3 tasks would make today a good day?", sub: today.length + (today.length === 1 ? " task" : " tasks") + " today. Star the three that matter most.", action: { label: "Pick Top 3", act: "show-today" } };
  };
  // A task with steps in progress: show the very next step.
  INSIGHT_RULES.nextstep = function (now, T) {
    const t = insOpen().filter((x) => x.subs && x.subs.length && x.subs.some((s) => !s.done) && (!x.due || x.due <= addDays(T, 2)))
      .sort((a, b) => (b.focus ? 1 : 0) - (a.focus ? 1 : 0) || (a.due || "9").localeCompare(b.due || "9"))[0];
    if (!t) return null;
    const s = t.subs.find((x) => !x.done), d = t.subs.filter((x) => x.done).length;
    return { id: "step:" + t.id, icon: "🎯", score: 62, tone: "info", title: "Next step: " + s.t, sub: t.title + " · " + d + " of " + t.subs.length + " done. Can you do it in the next hour?", action: { label: "Open", act: "open-task:" + t.id } };
  };
  // Waiting too long: decide, don't drag.
  INSIGHT_RULES.stale = function (now, T) {
    const t = insOpen().filter((x) => (x.due && daysBetween(x.due, T) >= 5) || (!x.due && insAgeDays(x, T) >= 14))
      .sort((a, b) => (a.due || "0").localeCompare(b.due || "0") || (a.created || 0) - (b.created || 0))[0];
    if (!t) return null;
    const age = t.due ? daysBetween(t.due, T) : insAgeDays(t, T);
    return { id: "stale:" + t.id, icon: "🗓", score: 58, tone: "info", title: "Still needed? " + t.title, sub: (t.due ? age + " days overdue" : "Waiting " + age + " days") + ". Do it today, or let it go.", action: { label: "Do today", act: "do-today:" + t.id } };
  };
  // A small task when the list is long: one quick win builds momentum.
  INSIGHT_RULES.quickwin = function (now, T) {
    const today = insOpen().filter((t) => t.due === T);
    if (today.length < 4 || state.tasks.some((t) => t.done && t.doneAt && iso(new Date(t.doneAt)) === T)) return null;
    const t = today.filter((x) => !x.subs.length && !x.focus && x.title.length <= 40).sort((a, b) => a.title.length - b.title.length)[0];
    if (!t) return null;
    return { id: "win:" + t.id, icon: "✅", score: 50, tone: "good", title: "Quick win: " + t.title, sub: "Nothing done yet today. Finish this in 5 minutes to get going.", action: { label: "Done", act: "done-task:" + t.id } };
  };
  // Before the next prayer: a natural checkpoint.
  INSIGHT_RULES.prayergap = function (now, T) {
    if (!settings.prayer) return null;
    let np; try { np = nextPrayer(now); } catch (e) { return null; }
    if (!np || np.tomorrow || np.name === "Sunrise") return null;
    const m = insMin(np.time) - (now.getHours() * 60 + now.getMinutes());
    if (m < 10 || m > 45) return null;
    const f = insOpen().find((t) => t.focus) || insOpen().find((t) => t.due === T);
    return { id: "pgap", icon: "🕌", score: 55, tone: "info", title: np.name + " in " + m + " min", sub: f ? "Enough time to move “" + f.title + "” forward." : "A good point to pause and reset.", action: f ? { label: "Open", act: "open-task:" + f.id } : { label: "Today", act: "show-today" } };
  };
  // Evening: close the loop so tomorrow starts clean.
  INSIGHT_RULES.evening = function (now, T) {
    if (now.getHours() < 20) return null;
    const left = insOpen().filter((t) => t.due && t.due <= T).length;
    if (!left) return null;
    return { id: "evening", icon: "🌙", score: 60, tone: "info", title: left + (left === 1 ? " task" : " tasks") + " still open today", sub: "Move them to tomorrow and pick tomorrow’s Top 3?", action: { label: "Close the day", act: "shutdown" } };
  };

  function buildInsights(now, all) {
    now = now || clock();
    const T = iso(now), list = [];
    Object.keys(INSIGHT_RULES).forEach((k) => { try { const c = INSIGHT_RULES[k](now, T); if (c) list.push(c); } catch (e) {} });
    list.sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
    if (all) return list;
    const hidden = settings.insHidden || {};
    const vis = list.filter((c) => hidden[c.id] !== T);
    const urgent = vis.filter((c) => c.score >= INS_URGENT).slice(0, 3), rest = vis.filter((c) => c.score < INS_URGENT);
    const room = 3 - urgent.length;
    if (room <= 0 || !rest.length) return urgent;
    const off = Math.floor(now.getTime() / (3 * 36e5)) % rest.length; // rotates every 3 hours
    const pick = [];
    for (let i = 0; i < Math.min(room, rest.length); i++) pick.push(rest[(off + i) % rest.length]);
    return urgent.concat(pick);
  }
  function renderInsights(now) {
    const cards = buildInsights(now);
    const el = $("insights");
    el.hidden = !cards.length;
    patchList(el, cards.map((c) => ({ k: c.id, h: '<li class="x-ins x-ins--' + c.tone + '" data-ins="' + esc(c.id) + '"><span class="x-ins__ic" aria-hidden="true">' + c.icon + '</span><div class="x-ins__tx"><b>' + esc(c.title) + "</b><span>" + esc(c.sub) + '</span><button type="button" class="x-ins__go" data-act="' + esc(c.action.act) + '">' + esc(c.action.label) + '</button></div><button type="button" class="x-ins__x" data-hide="' + esc(c.id) + '" aria-label="Hide this insight for today">✕</button></li>' })));
  }
  function moveTasks(list, due, msg) {
    if (!list.length) return;
    const before = list.map((t) => ({ t, due: t.due, focus: t.focus }));
    list.forEach((t) => { t.due = due; t.mod = nowMs(); primeReminder(t); });
    save(); renderAll();
    toast(msg, "Undo", () => { before.forEach((b) => { b.t.due = b.due; primeReminder(b.t); }); save(); renderAll(); toast("Restored"); });
  }
  function runInsightAction(act) {
    const T = todayIso();
    if (act === "reschedule-overdue") moveTasks(state.tasks.filter((t) => !t.done && t.due && t.due < T), T, "Moved overdue tasks to today");
    else if (act === "move-low") moveTasks(state.tasks.filter((t) => !t.done && !t.focus && t.due === T && (t.pri === "p3" || t.pri === "p4")), addDays(T, 1), "Moved Normal and Low tasks to tomorrow");
    else if (act === "show-today") { const el = $("hToday"); if (el) try { el.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }); } catch (e) {} }
    else if (act === "plan-week") openPlanner("week", T);
    else if (act === "shutdown") openShutdown();
    else if (act.indexOf("open-task:") === 0) { const t = state.tasks.find((x) => x.id === act.slice(10)); if (t) openTaskSheet(t); }
    else if (act.indexOf("do-today:") === 0) { const t = state.tasks.find((x) => x.id === act.slice(9)); if (t) moveTasks([t], T, "Moved to today"); }
    else if (act.indexOf("done-task:") === 0) { const t = state.tasks.find((x) => x.id === act.slice(10)); if (t) { setDone(t, true); save(); renderAll(); toast("Nice, one done"); } }
    else if (act === "review") openReview();
    else if (act === "show-bills") showTab("reminders");
    else if (act.indexOf("pay-bill:") === 0) { const b = findBill(act.slice(9)); if (b) payBill(b); }
    else if (act.indexOf("open-goal:") === 0) { const g = findGoal(act.slice(10)); if (g) openGoalSheet(g); }
    else if (act.indexOf("open-project:") === 0) { const p = findProject(act.slice(13)); if (p) openProjSheet(p); }
    else if (act.indexOf("add-cat:") === 0) { openAdd("task"); $("qInput").value = "#" + act.slice(8).toLowerCase() + " "; liveChips($("qInput"), $("qChips")); }
  }
  $("insights").addEventListener("click", (e) => {
    const x = e.target.closest("[data-hide]");
    if (x) { const T = todayIso(), cur = settings.insHidden || {}, h = {}; Object.keys(cur).forEach((k) => { if (cur[k] === T) h[k] = T; }); h[x.dataset.hide] = T; settings.insHidden = h; saveSettings(); renderInsights(clock()); return; }
    const b = e.target.closest("[data-act]"); if (b) runInsightAction(b.dataset.act);
  });

  /* ---- Next up: the next timed task today ---- */
  function nextUpTask(now) {
    const T = iso(now), ms = now.getTime();
    return state.tasks.filter((t) => !t.done && t.due === T && t.time && dueTs(t) >= ms - 15 * 60000).sort((a, b) => a.time.localeCompare(b.time))[0] || null;
  }
  function renderNextUp(now) {
    const t = nextUpTask(now), el = $("nextUp");
    if (!t) { el.hidden = true; el.innerHTML = ""; return; }
    const mins = Math.round((dueTs(t) - now.getTime()) / 60000);
    const rel = mins <= 0 ? "now" : mins < 60 ? "in " + mins + " min" : "in " + Math.floor(mins / 60) + " h" + (mins % 60 ? " " + (mins % 60) + " min" : "");
    el.hidden = false;
    el.innerHTML = '<button type="button" class="x-next__b" data-id="' + esc(t.id) + '"><span class="x-next__t"><small>Next up · ' + esc(fmtTime(t.time)) + " · " + rel + "</small><b>" + esc(t.title) + '</b></span><span class="x-cat ' + catCls(t.tag) + '">' + esc(t.tag) + "</span></button>";
  }
  $("nextUp").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) { const t = findTask(b.dataset.id); if (t) openTaskSheet(t); } });

  /* ================= v6 App Lock: device biometrics (WebAuthn) with a PIN fallback =================
     Honest scope: this is a privacy screen for this device. Data stays in this browser's storage; Cloudflare Access
     protects the web address. The PIN is stored only as a salted PBKDF2-SHA-256 hash. A PIN is required whenever the
     lock is on, so fingerprint/face problems never lock the user out; "Forgot PIN" offers a full reset (with a clear
     warning) as the last resort. Stored apart from app data, so imports and "Start fresh" never touch it. */
  const LOCK_KEY = "fikro-lock";
  const LOCK_AFTER = [0, 1, 5, 15]; // minutes in the background before locking again
  const PBKDF2_ITER = 150000;
  const lockCfg = (() => { try { const o = JSON.parse(store.get(LOCK_KEY) || "{}") || {}; return o && typeof o === "object" ? o : {}; } catch (e) { return {}; } })();
  if (LOCK_AFTER.indexOf(+lockCfg.after) < 0) lockCfg.after = 0;
  lockCfg.on = !!(lockCfg.on && lockCfg.pin && lockCfg.pin.hash);
  const lockState = { locked: false, hiddenAt: 0, fails: 0, until: 0, bioOk: null };
  function saveLock() { store.set(LOCK_KEY, JSON.stringify(lockCfg)); }
  const b64 = (buf) => { const a = new Uint8Array(buf); let s = ""; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
  const unb64 = (s) => { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
  const subtle = () => { try { return window.crypto && window.crypto.subtle ? window.crypto.subtle : null; } catch (e) { return null; } };
  function randBytes(n) { const a = new Uint8Array(n); window.crypto.getRandomValues(a); return a; }
  async function pinHash(pin, saltB64, iter) {
    const sub = subtle(); if (!sub) throw new Error("no-crypto");
    const key = await sub.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await sub.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(saltB64), iterations: iter }, key, 256);
    return b64(bits);
  }
  const validPin = (p) => /^\d{4,6}$/.test(String(p || ""));
  async function setPin(pin) {
    if (!validPin(pin)) throw new Error("PIN must be 4 to 6 digits");
    const salt = b64(randBytes(16));
    lockCfg.pin = { salt, iter: PBKDF2_ITER, hash: await pinHash(pin, salt, PBKDF2_ITER), len: String(pin).length };
    saveLock();
  }
  async function checkPin(pin) {
    if (!lockCfg.pin || !validPin(pin)) return false;
    const h = await pinHash(pin, lockCfg.pin.salt, lockCfg.pin.iter || PBKDF2_ITER);
    // constant-time-ish compare
    let diff = h.length ^ lockCfg.pin.hash.length; for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ lockCfg.pin.hash.charCodeAt(i % lockCfg.pin.hash.length);
    return diff === 0;
  }
  async function bioAvailable() {
    if (lockState.bioOk != null) return lockState.bioOk;
    try {
      lockState.bioOk = !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext !== false &&
        PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()));
    } catch (e) { lockState.bioOk = false; }
    return lockState.bioOk;
  }
  // Create a device-bound credential (fingerprint / face) for this site. Nothing is sent to a server.
  async function enrolBio() {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: randBytes(32), rp: { name: "BirdsVee" },
      user: { id: randBytes(16), name: "fikro-user", displayName: settings.name || "BirdsVee" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" },
      timeout: 60000, attestation: "none"
    } });
    if (!cred) throw new Error("cancelled");
    lockCfg.cred = b64(cred.rawId); saveLock();
    return true;
  }
  // Local presence check: the platform authenticator verified the user (fingerprint / face / device PIN).
  async function bioUnlock() {
    if (!lockCfg.cred) return false;
    const a = await navigator.credentials.get({ publicKey: { challenge: randBytes(32), allowCredentials: [{ type: "public-key", id: unb64(lockCfg.cred), transports: ["internal"] }], userVerification: "required", timeout: 60000 } });
    if (!a) return false;
    const flags = a.response && a.response.authenticatorData ? new Uint8Array(a.response.authenticatorData)[32] : 0x05;
    return (flags & 0x04) === 0x04; // UV flag
  }
  function showLock() {
    if (!lockCfg.on) return;
    lockState.locked = true;
    const el = $("lockScreen");
    el.hidden = false; $("app").setAttribute("inert", ""); $("app").setAttribute("aria-hidden", "true");
    $("lkPin").value = ""; $("lkMsg").textContent = ""; $("lkReset").hidden = true;
    $("lkBio").hidden = !lockCfg.cred;
    $("lkPin").setAttribute("maxlength", "6");
    root.classList.add("is-locked");
    setTimeout(() => { try { (lockCfg.cred ? $("lkBio") : $("lkPin")).focus({ preventScroll: true }); } catch (e) {} }, 30);
    if (lockCfg.cred && !lockState.autoTried) { lockState.autoTried = true; tryBio(); }
  }
  function hideLock() {
    lockState.locked = false; lockState.fails = 0; lockState.autoTried = false;
    $("lockScreen").hidden = true; root.classList.remove("is-locked");
    if (!overlays.length) { $("app").removeAttribute("inert"); $("app").removeAttribute("aria-hidden"); }
    syncHistory(); // v8: Back presses while locked may have used up our history entries
  }
  async function tryBio() {
    try { if (await bioUnlock()) { hideLock(); vibrate(10); return true; } } catch (e) { $("lkMsg").textContent = "Fingerprint or face didn't work. Use your PIN."; }
    return false;
  }
  async function tryPin() {
    const v = $("lkPin").value.trim();
    if (Date.now() < lockState.until) { $("lkMsg").textContent = "Too many tries. Wait " + Math.ceil((lockState.until - Date.now()) / 1000) + " s."; return false; }
    if (!validPin(v)) { $("lkMsg").textContent = "Enter your 4–6 digit PIN."; return false; }
    let ok = false; try { ok = await checkPin(v); } catch (e) { $("lkMsg").textContent = "This browser can't check the PIN."; return false; }
    if (ok) { hideLock(); return true; }
    lockState.fails++; $("lkPin").value = ""; vibrate([30, 40, 30]);
    if (lockState.fails >= 5) { lockState.until = Date.now() + 30000 * Math.pow(2, Math.min(4, lockState.fails - 5)); $("lkMsg").textContent = "Wrong PIN. Try again in " + Math.round((lockState.until - Date.now()) / 1000) + " s."; }
    else $("lkMsg").textContent = "Wrong PIN. " + (5 - lockState.fails) + " tries before a short wait.";
    $("lkReset").hidden = lockState.fails < 3;
    return false;
  }
  $("lkGo").onclick = tryPin;
  $("lkPin").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tryPin(); } });
  $("lkPin").addEventListener("input", () => { const v = $("lkPin").value.replace(/\D/g, "").slice(0, 6); if (v !== $("lkPin").value) $("lkPin").value = v; if (lockCfg.pin && v.length === lockCfg.pin.len) tryPin(); });
  $("lkBio").onclick = tryBio;
  $("lkForgot").onclick = () => { $("lkReset").hidden = false; };
  // Last-resort recovery: erase this device's BirdsVee data and the lock. A backup exported earlier can be imported after.
  $("lkResetGo").onclick = () => {
    if ($("lkResetTxt").value.trim().toUpperCase() !== "ERASE") { $("lkMsg").textContent = "Type ERASE to confirm."; return; }
    if (syncApi) syncApi.localReset(false); // F09: this device only; the cloud copy and other devices are not touched
    [KEY, KEY + "-lastgood", KEY + "-lastgood-day", LOCK_KEY].forEach((k) => store.del(k));
    Object.keys(lockCfg).forEach((k) => delete lockCfg[k]); lockCfg.on = false; lockCfg.after = 0;
    state = emptyState(); save(); flushSave(); hideLock(); renderAll(); gcImagesSoon();
    toast(settings.lang === "bn" ? "শুধু এই ডিভাইসে BirdsVee রিসেট হয়েছে। আপনার ক্লাউড কপি আর অন্য ডিভাইস যেমন ছিল তেমন আছে। সেটিংসে ক্লাউড সিঙ্ক আবার চালু করলে ডেটা নেমে আসবে।"
      : "BirdsVee was reset on this device only. Your cloud copy and other devices are unchanged. Turn on Cloud sync in Settings to download your data.", null, null, 8000);
  };
  document.addEventListener("visibilitychange", () => {
    if (!lockCfg.on) return;
    if (document.visibilityState === "hidden") lockState.hiddenAt = Date.now();
    else if (!lockState.locked && lockState.hiddenAt && Date.now() - lockState.hiddenAt >= lockCfg.after * 60000) showLock();
  });
  // Settings → App Lock
  async function paintLock() {
    const bio = await bioAvailable();
    $("sLockOn").checked = lockCfg.on;
    $("sLockBody").hidden = !lockCfg.on;
    $("sLockAfter").value = String(lockCfg.after);
    $("sLockBio").hidden = !bio; $("sLockBio").textContent = lockCfg.cred ? "Fingerprint / face: on · Remove" : "Use fingerprint or face";
    $("sLockNoBio").hidden = bio;
    $("sLockNoCrypto").hidden = !!subtle();
    $("sLockOn").disabled = !subtle();
  }
  $("sLockOn").onchange = async function () {
    if (this.checked) { this.checked = false; $("sPinRow").hidden = false; $("sPin1").value = ""; $("sPin2").value = ""; $("sLockMsg").textContent = "Choose a 4–6 digit PIN. You'll need it if fingerprint or face isn't available."; try { $("sPin1").focus(); } catch (e) {} return; }
    if (!(await confirmPinForChange())) { this.checked = true; return; }
    lockCfg.on = false; delete lockCfg.cred; delete lockCfg.pin; saveLock(); $("sLockMsg").textContent = "App Lock is off."; paintLock();
  };
  async function confirmPinForChange() {
    const p = window.prompt ? window.prompt("Enter your PIN to turn off App Lock") : null;
    if (p == null) return false;
    const ok = await checkPin(String(p).trim()); if (!ok) $("sLockMsg").textContent = "That PIN didn't match.";
    return ok;
  }
  $("sPinSave").onclick = async () => {
    const a = $("sPin1").value.trim(), b = $("sPin2").value.trim();
    if (!validPin(a)) { $("sLockMsg").textContent = "Use 4 to 6 digits."; return; }
    if (a !== b) { $("sLockMsg").textContent = "The two PINs don't match."; return; }
    try { await setPin(a); } catch (e) { $("sLockMsg").textContent = "This browser can't store a PIN securely, so App Lock is unavailable."; return; }
    lockCfg.on = true; saveLock(); $("sPinRow").hidden = true; $("sPin1").value = $("sPin2").value = "";
    $("sLockMsg").textContent = "App Lock is on. BirdsVee locks when opened" + (lockCfg.after ? " and after " + lockCfg.after + " min in the background." : " and whenever you leave it.");
    paintLock();
  };
  $("sPinCancel").onclick = () => { $("sPinRow").hidden = true; $("sLockMsg").textContent = ""; };
  $("sLockAfter").onchange = function () { lockCfg.after = +this.value; saveLock(); };
  $("sLockBio").onclick = async () => {
    if (lockCfg.cred) { delete lockCfg.cred; saveLock(); $("sLockMsg").textContent = "Fingerprint / face removed. Your PIN still works."; paintLock(); return; }
    try { await enrolBio(); $("sLockMsg").textContent = "Fingerprint / face is set up on this device."; }
    catch (e) { $("sLockMsg").textContent = "Couldn't set up fingerprint or face here. Your PIN still works."; }
    paintLock();
  };
  $("sLockNow").onclick = () => { closeOverlay($("settings"), false); showLock(); };
  const lockApi = { cfg: () => JSON.parse(JSON.stringify(lockCfg)), locked: () => lockState.locked, setPin, checkPin, show: showLock, tryPin, bioAvailable, enable: async (pin, after) => { await setPin(pin); lockCfg.on = true; lockCfg.after = after || 0; saveLock(); }, state: lockState };

  /* ================= v6 Install (PWA) ================= */
  let installEvt = null;
  const isStandalone = () => { try { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true; } catch (e) { return false; } };
  const isIOS = () => { const ua = navigator.userAgent || ""; return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); };
  const isIOSSafari = () => isIOS() && /Safari/.test(navigator.userAgent || "") && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent || "");
  function installMode() { return isStandalone() ? "installed" : installEvt ? "prompt" : isIOSSafari() ? "ios" : "none"; }
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvt = e; renderInstallBanner(); paintInstall(); });
  window.addEventListener("appinstalled", () => { installEvt = null; renderInstallBanner(); paintInstall(); toast("BirdsVee is installed ✓"); });
  async function doInstall() {
    const m = installMode();
    if (m === "prompt") {
      const e = installEvt; installEvt = null;
      try { e.prompt(); const r = await e.userChoice; if (r && r.outcome === "accepted") toast("Installing BirdsVee…"); } catch (er) {}
      renderInstallBanner(); paintInstall();
    } else if (m === "ios") openOverlay($("iosSheet"), $("iosClose"));
  }
  function renderInstallBanner() {
    const m = installMode(), hide = settings.installHidden && nowMs() - settings.installHidden < 30 * DAY;
    $("installBar").hidden = !(m === "prompt" || m === "ios") || !!hide;
  }
  function paintInstall() {
    const m = installMode();
    $("sInstall").hidden = !(m === "prompt" || m === "ios");
    $("sInstallTxt").textContent = m === "installed" ? "✓ Running as an installed app." : m === "prompt" ? "Add BirdsVee to your home screen. It opens full screen and works offline." :
      m === "ios" ? "On iPhone: tap Share, then “Add to Home Screen”." : "Use your browser menu → “Install app” or “Add to Home screen”.";
  }
  $("installGo").onclick = doInstall;
  $("sInstall").onclick = doInstall;
  $("installX").onclick = () => { settings.installHidden = nowMs(); saveSettings(); renderInstallBanner(); };
  $("iosClose").onclick = () => closeOverlay($("iosSheet"), false);

  /* ================= v6 Inbox + triage ================= */
  const inboxTasks = () => state.tasks.filter((t) => t.inbox && !t.done);
  function renderInboxChip() {
    const n = inboxTasks().length, el = $("inboxChip");
    el.hidden = !n;
    if (n) el.innerHTML = '<span aria-hidden="true">📥</span><span>Inbox · <b>' + n + "</b> to sort</span><span class=\"x-ib__go\">Triage</span>";
  }
  let triageQ = [], triageI = 0;
  function openTriage() {
    triageQ = inboxTasks().map((t) => t.id); triageI = 0;
    if (!triageQ.length) { toast("Inbox is empty ✓"); return; }
    openOverlay($("triageSheet"), null); paintTriage();
  }
  function paintTriage() {
    while (triageI < triageQ.length && !(findTask(triageQ[triageI]) || {}).inbox) triageI++;
    const t = findTask(triageQ[triageI]);
    if (!t) { closeOverlay($("triageSheet"), false); renderAll(); toast("Inbox sorted ✓"); return; }
    $("trCount").textContent = (triageI + 1) + " of " + triageQ.length;
    $("trTitle").textContent = t.title;
    $$("#trPri button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.p === t.pri));
    fillTagSelect($("trTag"), t.tag);
  }
  function triageSet(fn) {
    const t = findTask(triageQ[triageI]); if (!t) return;
    fn(t); t.mod = nowMs(); save(); triageI++; paintTriage();
  }
  $("trActs").onclick = (e) => {
    const b = e.target.closest("button[data-tr]"); if (!b) return;
    const T = todayIso(), a = b.dataset.tr;
    if (a === "skip") { triageI++; paintTriage(); return; }
    if (a === "edit") { const t = findTask(triageQ[triageI]); if (t) { delete t.inbox; save(); closeOverlay($("triageSheet"), false); openTaskSheet(t); } return; }
    if (a === "delete") { const t = findTask(triageQ[triageI]); if (t) { const undo = toBin("task", t, "trash"); triageI++; paintTriage(); toast("Moved to Trash", "Undo", () => { if (undo()) { renderAll(); toast("Task restored"); } }, 5000); } return; }
    triageSet((t) => {
      delete t.inbox;
      if (a === "today") t.due = T; else if (a === "tomorrow") t.due = addDays(T, 1); else if (a === "week") t.due = addDays(weekStartIso(T), 7);
      primeReminder(t);
    });
  };
  $("trPri").onclick = (e) => { const b = e.target.closest("button[data-p]"); if (!b) return; const t = findTask(triageQ[triageI]); if (t) { t.pri = b.dataset.p; save(); paintTriage(); } };
  $("trTag").onchange = function () { const t = findTask(triageQ[triageI]); if (t) { t.tag = mapCat(this.value); save(); } };
  $("trClose").onclick = () => { closeOverlay($("triageSheet"), false); renderAll(); };
  $("inboxChip").onclick = openTriage;

  /* ================= v6 Deen line (static prayer times for Dhaka) ================= */
  // v9: the Dhaka wall clock as a Date whose local fields read Dhaka time, on any device zone.
  // Built from UTC fields, so a phone zone that changes DST between "now" and "now in Dhaka" can't shift it by an hour.
  function dhakaNow(d) { d = d || clock(); const u = new Date(d.getTime() + APP_TZ_OFFSET * 60000); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), u.getUTCHours(), u.getUTCMinutes(), u.getUTCSeconds()); }
  const offDhaka = (d) => (d || clock()).getTimezoneOffset() !== -APP_TZ_OFFSET;
  function nextPrayer(now) {
    now = dhakaNow(now);
    const T = iso(now), hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    const pt = prayerTimes(T, { shafi: settings.asr === "shafi" });
    const order = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
    for (const n of order) if (pt[n] && pt[n] > hm) return { name: n, time: pt[n], pt, tomorrow: false };
    const pt2 = prayerTimes(addDays(T, 1), { shafi: settings.asr === "shafi" });
    return { name: "Fajr", time: pt2.Fajr, pt, tomorrow: true };
  }
  function renderDeen(now) {
    const el = $("deenLine");
    if (!settings.prayer) { el.hidden = true; return; }
    const np = nextPrayer(now), pt = np.pt;
    el.hidden = false;
    const order = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"], rest = np.tomorrow ? [] : order.slice(order.indexOf(np.name) + 1);
    el.innerHTML = '<span class="x-deen__ic" aria-hidden="true">🕌</span><span class="x-deen__tx"><b>Next: ' + np.name + " " + fmtTime(np.time) + (np.tomorrow ? " (tomorrow)" : "") + "</b><small>" +
      (rest.length ? "Then " + rest.map((n) => n + " " + fmtTime(pt[n])).join(" · ") : "Isha was " + fmtTime(pt.Isha)) + "</small></span>" +
      '<span class="x-deen__tz">' + (offDhaka(now) ? "Dhaka " + fmtTime(pad(dhakaNow(now).getHours()) + ":" + pad(dhakaNow(now).getMinutes())) : "") + "</span>";
    el.setAttribute("aria-label", "Prayer times for Dhaka, approximate. Next: " + np.name + " at " + fmtTime(np.time));
  }

  /* ================= v6 Pinned quick links ================= */
  // F12: installs from before 14.13 keep the links they always had; a new install starts with general ones only.
  const DEFAULT_LINKS = [
    { name: "Gmail", url: "https://mail.google.com/" },
    { name: "Calendar", url: "https://calendar.google.com/" }
  ].concat(installKind === "existing" ? [{ name: "Rail Sheba", url: "https://eticket.railway.gov.bd/" }] : []);
  function cleanLinks(a) {
    const okUrl = (u) => { try { const x = new URL(u); return x.protocol === "https:" && /\./.test(x.hostname) && !/[\s<>"]/.test(u); } catch (e) { return false; } };
    return (Array.isArray(a) ? a : []).map((x) => ({ name: String((x && x.name) || "").replace(/\s+/g, " ").trim().slice(0, 24), url: String((x && x.url) || "").trim() }))
      .filter((x) => x.name && okUrl(x.url)).slice(0, 8);
  }
  const links = () => (Array.isArray(settings.links) ? cleanLinks(settings.links) : DEFAULT_LINKS);
  function renderLinks() {
    const l = links(), el = $("quickLinks");
    el.hidden = !l.length;
    el.innerHTML = l.map((x) => '<a class="x-qlink" href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.name) + "</a>").join("");
  }
  function paintLinks() {
    $("sLinks").innerHTML = links().map((x, i) => '<li class="x-sub"><span class="x-lk__n">' + esc(x.name) + '</span><small class="x-lk__u">' + esc(x.url.replace(/^https:\/\//, "").replace(/\/$/, "")) + '</small><button class="x-rm" type="button" data-i="' + i + '" aria-label="Remove ' + esc(x.name) + '">✕</button></li>').join("");
  }
  $("sLinks").onclick = (e) => { const b = e.target.closest("[data-i]"); if (!b) return; const l = links().slice(); l.splice(+b.dataset.i, 1); settings.links = l; saveSettings(); paintLinks(); renderLinks(); };
  $("sLinkAdd").onclick = () => {
    const n = $("sLinkName").value.trim(); let u = $("sLinkUrl").value.trim();
    if (u && !/^https?:\/\//i.test(u)) u = "https://" + u;
    u = u.replace(/^http:\/\//i, "https://");
    const ok = cleanLinks([{ name: n, url: u }]);
    if (!ok.length) { $("sLinkMsg").textContent = "Add a name and a web address."; return; }
    const l = links().slice(); if (l.length >= 8) { $("sLinkMsg").textContent = "Up to 8 links."; return; }
    l.push(ok[0]); settings.links = l; saveSettings(); $("sLinkName").value = $("sLinkUrl").value = ""; $("sLinkMsg").textContent = ""; paintLinks(); renderLinks();
  };

  /* ================= v6 Daily shutdown ritual ================= */
  function renderShutdownCta(now) {
    const T = iso(now), el = $("shutdownCta");
    el.hidden = !(now.getHours() >= 17 && settings.shutdownDay !== T);
  }
  let sdPicks = [];
  function openShutdown() {
    const T = todayIso(), T1 = addDays(T, 1);
    const done = state.tasks.filter((t) => t.done && t.doneAt && iso(new Date(t.doneAt)) === T).length;
    const left = state.tasks.filter((t) => !t.done && t.due && t.due <= T).sort((a, b) => rank[a.pri] - rank[b.pri] || a.due.localeCompare(b.due));
    $("sdSummary").textContent = done ? "You finished " + done + (done === 1 ? " task" : " tasks") + " today. Alhamdulillah." : "A quiet day. Tomorrow is a fresh page.";
    $("sdLeft").innerHTML = left.length ? left.map((t) => '<li><label class="x-toggle x-toggle--row"><input type="checkbox" checked data-id="' + esc(t.id) + '" /><span>' + esc(t.title) + '<small>' + esc(fmtWhen(t, T)) + (t.pri !== "p3" ? " · " + t.pri.toUpperCase() : "") + "</small></span></label></li>").join("") : '<li class="x-hint">Nothing left over. 🎉</li>';
    $("sdLeftH").hidden = !left.length;
    const cand = state.tasks.filter((t) => !t.done && (!t.due || t.due <= T1)).sort((a, b) => (b.focus - a.focus) || rank[a.pri] - rank[b.pri] || (a.due || "9").localeCompare(b.due || "9") || a.order - b.order).slice(0, 40);
    const existing = (planOf(T1).top || []).map((x) => x && x.task).filter((id) => findTask(id));
    sdPicks = existing.length ? existing.slice(0, 3) : cand.slice(0, 3).map((t) => t.id);
    $("sdTop").innerHTML = [0, 1, 2].map((i) => '<label class="x-field"><span>Tomorrow #' + (i + 1) + '</span><select class="x-input" data-i="' + i + '"><option value="">—</option>' + cand.map((t) => '<option value="' + esc(t.id) + '"' + (sdPicks[i] === t.id ? " selected" : "") + ">" + esc(t.title.slice(0, 60)) + "</option>").join("") + "</select></label>").join("");
    openOverlay($("shutdownSheet"), null);
  }
  function closeDay() {
    const T = todayIso(), T1 = addDays(T, 1);
    const moved = [];
    $$("#sdLeft input[type=checkbox]").forEach((c) => { if (c.checked) { const t = findTask(c.dataset.id); if (t && !t.done) { t.due = T1; t.mod = nowMs(); primeReminder(t); moved.push(t); } } });
    const picks = $$("#sdTop select").map((s) => s.value).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 3);
    if (picks.length) state.plans[T1] = Object.assign({}, state.plans[T1], { top: picks.map((id) => ({ t: "", task: id })) });
    settings.shutdownDay = T; saveSettings(); save(); flushSave();
    closeOverlay($("shutdownSheet"), false); renderAll();
    toast("Day closed. " + (moved.length ? moved.length + " moved to tomorrow. " : "") + "Rest well 🌙", null, null, 4000);
    return { moved: moved.length, picks };
  }
  $("shutdownCta").onclick = openShutdown;
  $("sdGo").onclick = closeDay;
  $("sdCancel").onclick = () => closeOverlay($("shutdownSheet"), false);
  // Morning: tomorrow's picks become today's Top 3 when Top 3 is empty (once per day).
  function applyPlannedFocus() {
    const T = todayIso(); if (settings.autoFocusDay === T) return;
    if (openFocus().length) return;
    const ids = ((state.plans[T] || {}).top || []).map((x) => x && x.task).filter(Boolean);
    let n = 0; ids.forEach((id) => { const t = findTask(id); if (t && !t.done && n < 3) { t.focus = true; n++; } });
    if (n) { settings.autoFocusDay = T; saveSettings(); save(); }
  }

  /* ================= v6 Weekly review wizard (3 steps) ================= */
  let rvStep = 0;
  function openReview() { rvStep = 0; openOverlay($("reviewSheet"), null); paintReview(); }
  function paintReview() {
    const T = todayIso(), k = weekKey(T), p = planOf(k), ws = weekStartIso(T), nk = weekKey(addDays(ws, 7));
    let cur = 0, prev = 0; const by = {};
    for (let i = 0; i < 7; i++) { const d = addDays(ws, i); if (d <= T) { cur += dayTotal(d); prev += dayTotal(addDays(ws, i - 7)); const o = state.log[d] || {}; Object.keys(o).forEach((c) => { by[c] = (by[c] || 0) + o[c]; }); } }
    const steps = $$("#reviewSheet .x-rv__step");
    steps.forEach((s, i) => { s.hidden = i !== rvStep; });
    $("rvDots").innerHTML = [0, 1, 2].map((i) => '<i class="' + (i === rvStep ? "is-on" : i < rvStep ? "is-done" : "") + '"></i>').join("");
    $("rvBack").hidden = rvStep === 0; $("rvNext").textContent = rvStep === 2 ? "Finish" : "Next";
    if (rvStep === 0) {
      $("rvStats").innerHTML = "<b>" + cur + "</b> done this week · " + (cur - prev >= 0 ? "+" : "") + (cur - prev) + " vs the same days last week" + (Object.keys(by).length ? "<small>" + CATS.filter((c) => by[c]).map((c) => c + " " + by[c]).join(" · ") + "</small>" : "");
      $("rvWell").value = p.well || ""; $("rvImprove").value = p.improve || "";
    } else if (rvStep === 1) {
      const over = state.tasks.filter((t) => !t.done && t.due && t.due < T), inb = inboxTasks().length;
      $("rvLoose").innerHTML = (over.length ? "<p><b>" + over.length + "</b> overdue " + (over.length === 1 ? "task" : "tasks") + '.</p><div class="x-btns"><button type="button" class="x-btn2" data-rv="over-next">Move to next week</button><button type="button" class="x-btn2" data-rv="over-today">Move to today</button></div>' : "<p>No overdue tasks ✓</p>") +
        (inb ? "<p><b>" + inb + "</b> in your Inbox.</p><div class=\"x-btns\"><button type=\"button\" class=\"x-btn2\" data-rv=\"triage\">Triage inbox</button></div>" : "<p>Inbox is empty ✓</p>");
    } else {
      $("rvNextFocus").value = planOf(nk).focus || p.next || "";
    }
  }
  function saveReviewStep() {
    const T = todayIso(), k = weekKey(T), nk = weekKey(addDays(weekStartIso(T), 7));
    if (rvStep === 0) { planField(k, "well", $("rvWell").value); planField(k, "improve", $("rvImprove").value); }
    if (rvStep === 2) { const v = $("rvNextFocus").value; planField(k, "next", v); planField(nk, "focus", v); }
    save();
  }
  $("rvNext").onclick = () => { saveReviewStep(); if (rvStep === 2) { flushSave(); closeOverlay($("reviewSheet"), false); renderAll(); toast("Weekly review saved ✓"); return; } rvStep++; paintReview(); };
  $("rvBack").onclick = () => { saveReviewStep(); rvStep = Math.max(0, rvStep - 1); paintReview(); };
  $("rvClose").onclick = () => { saveReviewStep(); closeOverlay($("reviewSheet"), false); renderAll(); };
  $("rvLoose").onclick = (e) => {
    const b = e.target.closest("[data-rv]"); if (!b) return; const T = todayIso();
    const over = state.tasks.filter((t) => !t.done && t.due && t.due < T);
    if (b.dataset.rv === "over-next") { over.forEach((t) => { t.due = addDays(weekStartIso(T), 7); primeReminder(t); }); save(); paintReview(); }
    else if (b.dataset.rv === "over-today") { over.forEach((t) => { t.due = T; primeReminder(t); }); save(); paintReview(); }
    else if (b.dataset.rv === "triage") { saveReviewStep(); closeOverlay($("reviewSheet"), false); openTriage(); }
  };

  /* ================= v6 Keyboard shortcuts (desktop) ================= */
  const SHORTCUTS = [["/ or Ctrl K / ⌘ K", "Search everything"], ["n", "New task"], ["1 – 3", "Tasks · Notes · Reminders"], ["t u a p", "Today · Upcoming · All · Plan"], ["i", "Triage inbox"], ["b", "Morning brief"], ["?", "Help & guide"], ["Esc", "Close sheet"], ["↑ ↓ Enter", "Move through search results"]];
  $("kbList").innerHTML = SHORTCUTS.map((s) => "<li><kbd>" + esc(s[0]) + "</kbd><span>" + esc(s[1]) + "</span></li>").join("");
  const typingIn = (el) => el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
  document.addEventListener("keydown", (e) => {
    if (lockState.locked) return;
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (overlays.indexOf($("searchSheet")) < 0) openSearch(""); else $("srInput").focus(); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target) || overlays.length) return;
    if (e.key === "/") { e.preventDefault(); openSearch(""); }
    else if (e.key === "?") { e.preventDefault(); openHelp(); }
    else if (e.key === "b" || e.key === "B") { e.preventDefault(); openBrief(); }
    else if (e.key === "n") { e.preventDefault(); openAdd("task"); }
    else if (e.key === "i") { e.preventDefault(); openTriage(); }
    else if (/^[1-4]$/.test(e.key)) { e.preventDefault(); const sec = ["tasks", "notes", "reminders", "lists"][+e.key - 1]; showTab(sec === "tasks" ? settings.taskSub : sec); }
    else if ("tuap".indexOf(e.key) > -1 && e.key.length === 1) { e.preventDefault(); showTab({ t: "today", u: "upcoming", a: "tasks", p: "plan" }[e.key]); }
  });
  $("kbClose").onclick = () => closeOverlay($("kbSheet"), false);
  $("sKeys").onclick = () => openOverlay($("kbSheet"), $("kbClose"));

  /* ================= v6 Import merge + data portability ================= */
  function importMode() { const r = document.querySelector('input[name="impMode"]:checked'); return r ? r.value : "replace"; }
  // Merge a backup into the current data. Same id: the newer copy wins (tasks by `mod`, notes by `updated`);
  // otherwise local wins. Logs keep the larger count per day and category (no double counting).
  function mergeState(cur, inc) {
    let added = 0, updated = 0, kept = 0;
    const mergeArr = (a, b, newer) => {
      const map = new Map(a.map((x) => [x.id, x]));
      b.forEach((x) => { const y = map.get(x.id); if (!y) { map.set(x.id, x); added++; } else if (newer(x, y)) { map.set(x.id, x); updated++; } else kept++; });
      return Array.from(map.values());
    };
    const tasks = mergeArr(cur.tasks, inc.tasks, (x, y) => (x.mod || 0) > (y.mod || 0));
    const notes = mergeArr(cur.notes, inc.notes, (x, y) => (x.updated || 0) > (y.updated || 0));
    const goals = mergeArr(cur.goals, inc.goals, () => false), projects = mergeArr(cur.projects, inc.projects, () => false);
    const bills = mergeArr(cur.bills || [], inc.bills || [], (x, y) => (x.mod || 0) > (y.mod || 0));
    const lists = mergeArr(cur.lists || [], inc.lists || [], (x, y) => (x.mod || 0) > (y.mod || 0));
    const binMerge = (a, b) => { const m = new Map(); (a || []).concat(b || []).forEach((e) => { const k = e.kind + ":" + e.item.id; if (!m.has(k) || m.get(k).at < e.at) m.set(k, e); }); return Array.from(m.values()); };
    const log = JSON.parse(JSON.stringify(cur.log));
    Object.keys(inc.log).forEach((d) => { const o = log[d] = log[d] || {}; Object.keys(inc.log[d]).forEach((c) => { o[c] = Math.max(o[c] || 0, inc.log[d][c]); }); });
    const plans = Object.assign({}, inc.plans);
    Object.keys(cur.plans).forEach((k) => { plans[k] = Object.assign({}, inc.plans[k] || {}, cur.plans[k]); });
    // keep the at-most-3 Top 3 rule
    let f = 0; tasks.forEach((t) => { if (t.focus && !t.done) { f++; if (f > 3) t.focus = false; } });
    return { state: normalise({ tasks, notes, log, goals, projects, plans, bills, lists, archive: binMerge(cur.archive, inc.archive), trash: binMerge(cur.trash, inc.trash) }), added, updated, kept };
  }
  // Versioned schema notes travel inside every export (foundation for a future personal-OS sync).
  const SCHEMA_DOC = {
    name: "fikro", version: DATA_VERSION, docs: "https://fikro.mdhafijurrahman.com/ (local-first; this file is the full data)",
    entities: {
      tasks: "id, title, pri (p1 Urgent … p4 Low), due (YYYY-MM-DD), time (HH:MM, Asia/Dhaka), tag (category), done, doneAt (ms), focus (Top 3), rec (daily|weekly|monthly), recDay, recWd (0=Sun), series (repeat series id), subs[{id,t,done}], notes, project, goal, lead (reminder minutes), inbox, order, created, mod",
      notes: "id, title, label, body (markdown-ish; '- [ ]' checklists), color, pinned, updated",
      lists: "id, name, budget (BDT, 0 = none), items[{id, t, qty (free text, e.g. \"5 kg\"), price (BDT per unit; line = price × qty number, qty defaults to 1), done}], created, mod",
      goals: "id, title, why, cat, horizon (week|month|quarter|year), hKey, due, measure (tasks|count), target, unit, current, status (active|achieved|paused)",
      projects: "id, name, cat, goal, due, status (planning|active|hold|done), ms[{id,t,done}]",
      plans: "{ periodKey: fields } where periodKey is YYYY-MM-DD, YYYY-Www, YYYY-MM or YYYY",
      log: "{ YYYY-MM-DD: { category: completions } } (survives deleted tasks; drives streaks)",
      bills: "id, name, cat (subscription|rent|utility|loan|insurance|card|school|other), amount, cur (BDT…), due, rec (monthly|quarterly|half|yearly|custom|once), every (days, custom), lead (days before), anchor (day of month), method, notes, auto, url, history[{at,due,amount,cur}], paid (one-time), created, mod",
      archive: "[{ kind (task|note|goal|project|bill), at (ms), item }] hidden from active views, restorable",
      trash: "[{ kind, at (ms deleted), item }] restorable; purged 30 days after `at`",
      images: "export only: { imageId: data URL } for note images (notes[].imgs[{id,w,h,size,type}] reference them); stored in IndexedDB on the device"
    },
    changes: { 7: "bills (renewals & payments), archive, trash, pinned tasks, task verb, note images (IndexedDB, base64 in exports)", 6: "priority p1..p4 (was high/med/low), series ids for repeating tasks, inbox flag, mod timestamps", 5: "goals, projects, plans", 4: "appearance settings" }
  };
  // Old sync stub (pre-14.11), kept unused for reference. Real sync: see "v14.11 Cloud sync" below.
  const syncStub = { configured: () => !!(settings.sync && settings.sync.enabled && /^https:\/\//.test(settings.sync.endpoint)), payload: () => serialise({ exported: new Date().toISOString(), schema: SCHEMA_DOC }), push: () => Promise.resolve({ ok: false, reason: "Sync is not set up yet (planned: Cloudflare Worker + KV)." }) };

  /* ================= v6 Settings sections ================= */
  function paintV6Settings() {
    $$("#sLayout button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === settings.layout));
    $$("#sLang button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === lang()));
    $$("#sStyle button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === uiStyle()));
    $("sStyleHint").textContent = uiStyle() === "hark" ? "Calm sky gradient." : "Same design over a photo of the time of day.";
    $("sAutoParent").checked = settings.autoParent;
    $("sPrayer").checked = settings.prayer;
    $$("#sAsr button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === settings.asr));
    paintLinks(); paintInstall(); paintLock(); paintRecovery();
  }
  $("sStyle").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; setStyle(b.dataset.v); paintV6Settings(); };
  $("sLang").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; setLang(b.dataset.v); paintV6Settings(); };
  $("sLayout").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; settings.layout = b.dataset.v; saveSettings(); paintV6Settings(); renderAll(); };
  $("sAutoParent").onchange = function () { settings.autoParent = this.checked; saveSettings(); };
  $("sPrayer").onchange = function () { settings.prayer = this.checked; saveSettings(); renderAll(); };
  function paintHijriHint() { const h = hijriAt(clock()); $("sHijriTxt").textContent = "Today: " + h.text + (h.afterMaghrib ? " (after Maghrib)" : "") + ". Bangladesh usually runs one day behind Saudi (Umm al-Qura), so the default is −1."; }
  $("sHijri").onchange = function () { settings.hijriAdj = Math.max(-2, Math.min(2, +this.value || 0)); saveSettings(); paintHijriHint(); renderAll(); };
  $("sAsr").onclick = (e) => { const b = e.target.closest("button[data-v]"); if (!b) return; settings.asr = b.dataset.v; saveSettings(); paintV6Settings(); renderAll(); };
  // Recovery: copies kept aside (unreadable data, pre-migration copies, last good copy) can be downloaded.
  function recoveryKeys() {
    const out = [];
    try { if (persistent) for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(KEY + "-") === 0 && !/-lastgood-day$/.test(k)) out.push(k); } } catch (e) {}
    return out.sort();
  }
  function paintRecovery() {
    const ks = recoveryKeys();
    $("sRecovery").hidden = !ks.length;
    $("sRecList").innerHTML = ks.map((k) => '<li><button type="button" class="x-link" data-rk="' + esc(k) + '">Download ' + esc(k.replace(KEY + "-", "").replace(/-(\d{10,})$/, (m, n) => " (" + new Date(+n).toLocaleDateString(DLOC()) + ")")) + "</button></li>").join("");
  }
  $("sRecList").onclick = (e) => {
    const b = e.target.closest("[data-rk]"); if (!b) return;
    const raw = store.get(b.dataset.rk) || "";
    const blob = new Blob([raw], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "birdsvee-" + b.dataset.rk.replace(KEY + "-", "") + ".json";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (recovered) setTimeout(() => toast("Saved data was damaged. Restored the copy from " + recovered + ".", null, null, 7000), 400);

  /* ================= v7 Hijri date (banner) =================
     Umm al-Qura via Intl (islamic-umalqura), falling back to Intl "islamic", then to the tabular (civil) algorithm.
     A Settings adjustment of −2…+2 days (default −1: Bangladesh's moon sighting usually trails Saudi by a day).
     The Islamic day begins at sunset, so the date turns at Maghrib (Dhaka prayer times), not at midnight. */
  const HIJRI_MONTHS = ["Muharram", "Safar", "Rabiʿ I", "Rabiʿ II", "Jumada I", "Jumada II", "Rajab", "Shaʿban", "Ramadan", "Shawwal", "Dhu al-Qiʿdah", "Dhu al-Hijjah"];
  function hijriTabular(y, m, d) { // civil (Kuwaiti) arithmetic calendar; y/m/d Gregorian
    const jd = Math.floor(Date.UTC(y, m - 1, d) / DAY) + 2440588;
    let l = jd - 1948440 + 10632; const n = Math.floor((l - 1) / 10631); l = l - 10631 * n + 354;
    const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const hm = Math.floor((24 * l) / 709), hd = l - Math.floor((709 * hm) / 24), hy = 30 * n + j - 30;
    return { d: hd, m: hm, y: hy, src: "tabular" };
  }
  let hijriFmt = null;
  function hijriFormatter() {
    if (hijriFmt !== null) return hijriFmt;
    hijriFmt = false;
    for (const cal of ["islamic-umalqura", "islamic"]) {
      try {
        const f = new Intl.DateTimeFormat("en-u-ca-" + cal + "-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
        if (f.resolvedOptions().calendar === cal) { hijriFmt = { f, cal }; break; }
      } catch (e) {}
    }
    return hijriFmt;
  }
  // Hijri parts for a Gregorian calendar day (YYYY-MM-DD).
  function hijriOf(isoDay, opt) {
    const y = +isoDay.slice(0, 4), m = +isoDay.slice(5, 7), d = +isoDay.slice(8, 10);
    const hf = opt && opt.tabular ? false : hijriFormatter();
    if (hf) {
      try {
        const p = {}; hf.f.formatToParts(new Date(Date.UTC(y, m - 1, d, 12))).forEach((x) => { p[x.type] = x.value; });
        const hy = parseInt(p.year, 10), hm = parseInt(p.month, 10), hd = parseInt(p.day, 10);
        if (hy > 1000 && hm >= 1 && hm <= 12 && hd >= 1 && hd <= 30) return { d: hd, m: hm, y: hy, src: hf.cal };
      } catch (e) {}
    }
    return hijriTabular(y, m, d);
  }
  function hijriAdj() { const a = Math.round(+settings.hijriAdj); return isFinite(a) ? Math.max(-2, Math.min(2, a)) : -1; }
  // The Hijri date at a moment in Dhaka: after Maghrib it is already the next Islamic day.
  function hijriAt(now, opt) {
    opt = opt || {};
    now = dhakaNow(now); // v9: Maghrib is a Dhaka moment
    const T = iso(now), hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    let after = false;
    try { const mg = prayerTimes(T, {}).Maghrib; after = !!mg && hm >= mg; } catch (e) {}
    const day = addDays(T, (after ? 1 : 0) + (opt.adj != null ? opt.adj : hijriAdj()));
    const h = hijriOf(day, opt);
    return { d: h.d, m: h.m, y: h.y, src: h.src, afterMaghrib: after, text: h.d + " " + HIJRI_MONTHS[h.m - 1] + " " + h.y + " AH" };
  }
  function hijri(now) { try { return hijriAt(now).text; } catch (e) { return ""; } }

  /* ================= v7 Tasks sub-views (Today · Upcoming · All · Plan) + pinned filter chips ================= */
  function placeSubNav(view) {
    const slot = $(VIEW[view]) && $(VIEW[view]).querySelector(".x-subslot");
    if (slot && $("subNav").parentNode !== slot) slot.appendChild($("subNav"));
    $$("#subNav [data-sub]").forEach((b) => { const on = b.dataset.sub === view; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    renderPinChips();
  }
  $("subNav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sub]");
    if (b) { if (b.dataset.sub === tab) window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" }); else showTab(b.dataset.sub); return; }
    const c = e.target.closest("[data-pin]"); if (c) applyPinChip(c.dataset.pin);
  });
  // Arrow keys move between the sub-view tabs (tablist pattern).
  $("subNav").addEventListener("keydown", (e) => {
    const b = e.target.closest("[data-sub]"); if (!b || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
    e.preventDefault(); const i = SUBS.indexOf(b.dataset.sub) + (e.key === "ArrowRight" ? 1 : -1), n = SUBS[(i + SUBS.length) % SUBS.length];
    showTab(n); const nb = $$("#subNav [data-sub]").find((x) => x.dataset.sub === n); if (nb) nb.focus();
  });
  /* Pinned filters: a category ("#Work") or a priority ("p1") pinned as a chip above the Tasks views. */
  const pinLabel = (k) => (/^p[1-4]$/.test(k) ? k.toUpperCase() + " " + PRI_LABEL[k] : "#" + k.slice(1).toLowerCase());
  function cleanPins(a) { return (Array.isArray(a) ? a : []).map(String).filter((k, i, arr) => (/^p[1-4]$/.test(k) || (k[0] === "#" && CATS.indexOf(k.slice(1)) > -1)) && arr.indexOf(k) === i).slice(0, 6); }
  function pinActive(k) { return tab === "tasks" && (/^p/.test(k) ? priFilter === k && !catFilter : catFilter === k.slice(1) && !priFilter); }
  function renderPinChips() {
    const pins = cleanPins(settings.pinChips), el = $("pinChips");
    el.hidden = !pins.length;
    el.innerHTML = pins.map((k) => '<button type="button" class="x-chip x-pinchip' + (/^p/.test(k) ? " x-chip--" + k : " " + catCls(k.slice(1))) + '" data-pin="' + esc(k) + '" aria-pressed="' + pinActive(k) + '"><span aria-hidden="true">📌</span>' + (/^p/.test(k) ? ICON.flag : '<i class="d"></i>') + esc(pinLabel(k)) + "</button>").join("");
  }
  function applyPinChip(k) {
    const on = pinActive(k);
    catFilter = ""; priFilter = "";
    if (!on) { if (/^p/.test(k)) priFilter = k; else catFilter = k.slice(1); }
    $$("#catFilters button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.c === catFilter));
    $$("#priFilters button").forEach((x) => x.setAttribute("aria-pressed", x.dataset.p === priFilter));
    dirty.tasks = true; // the All view re-renders with the new filter when shown
    if (tab !== "tasks") showTab("tasks"); else renderTasks();
    renderPinChips();
  }
  // "Pin filter" in All: pins the active category or priority (or unpins it).
  function currentFilterKey() { return priFilter && !catFilter ? priFilter : catFilter && !priFilter ? "#" + catFilter : ""; }
  function paintPinBtn() {
    const k = currentFilterKey(), b = $("pinFilter"), pins = cleanPins(settings.pinChips);
    b.hidden = !k;
    if (k) { const on = pins.indexOf(k) > -1; b.textContent = on ? "Unpin " + pinLabel(k) : "📌 Pin " + pinLabel(k); b.setAttribute("aria-pressed", String(on)); }
  }
  $("pinFilter").onclick = () => {
    const k = currentFilterKey(); if (!k) return;
    const pins = cleanPins(settings.pinChips), i = pins.indexOf(k);
    if (i > -1) pins.splice(i, 1); else { if (pins.length >= 6) { toast("Up to 6 pinned filters"); return; } pins.push(k); }
    settings.pinChips = pins; saveSettings(); paintPinBtn(); renderPinChips();
    toast(i > -1 ? "Unpinned " + pinLabel(k) : "Pinned " + pinLabel(k) + " to the top of Tasks");
  };

  /* ---- Pinned tasks float to the top of their list ---- */
  const pinFirst = (list) => list.filter((t) => t.pinned).concat(list.filter((t) => !t.pinned));

  /* ---- Upcoming: open tasks after today, by day for two weeks, then later ---- */
  function renderUpcoming() {
    dirty.upcoming = false;
    const T = todayIso(), end = addDays(T, 14);
    const up = state.tasks.filter((t) => !t.done && t.due > T).sort((a, b) => (a.due + (a.time || "99")).localeCompare(b.due + (b.time || "99")) || a.order - b.order);
    const byDay = new Map(), later = [];
    up.forEach((t) => { if (t.due <= end) { if (!byDay.has(t.due)) byDay.set(t.due, []); byDay.get(t.due).push(t); } else later.push(t); });
    const groups = [];
    byDay.forEach((list, d) => groups.push({ k: "d:" + d, label: daysBetween(T, d) < 7 ? fmtDue(d, T) + " · " + fmtD(d, { day: "numeric", month: "short" }) : fmtD(d, { weekday: "long", day: "numeric", month: "short" }), list: pinFirst(list), T, o: { noDate: true }, cap: 10 }));
    if (later.length) groups.push({ k: "later", label: "Later", list: pinFirst(later), T, o: {}, cap: 30 });
    const wrap = $("upGroups");
    if (!groups.length) { wrap.innerHTML = '<ul class="x-list x-sec">' + emptyHTML("Nothing planned ahead", "Type “fri”, “20 oct” or “next week” when adding to plan ahead.", "🗓") + "</ul>"; }
    else { if (wrap.querySelector(".x-sec > ul.x-list:not([data-group])")) wrap.innerHTML = ""; renderGroups(wrap, groups); }
    const wk = up.filter((t) => t.due <= addDays(T, 7)).length;
    $("upCount").textContent = up.length ? up.length + " ahead" : ""; // short: the header shares its row with two buttons
  }

  /* ================= v7 Archive + Trash =================
     Archive: finished or parked items, hidden from active views, searchable ("archived"), restorable.
     Trash: everything deleted lands here first; restore, delete forever, empty; auto-purged after 30 days.
     Both live outside the active arrays, so every active view, stat and rule ignores them by construction. */
  const KIND_ARR = { task: "tasks", note: "notes", goal: "goals", project: "projects", bill: "bills" };
  const KIND_LABEL = { task: "Task", note: "Note", goal: "Goal", project: "Project", bill: "Payment" };
  const KIND_ICON = { task: "✓", note: "📝", goal: "🎯", project: "📁", bill: "💳" };
  function binOf(where) { return where === "archive" ? state.archive : state.trash; }
  // Move an active item to the Archive or the Trash. Returns an undo function.
  function toBin(kind, item, where) {
    const arr = state[KIND_ARR[kind]], idx = arr.indexOf(item);
    if (idx < 0) return () => {};
    arr.splice(idx, 1);
    if (kind === "task" && item.focus) item.focus = false;
    const entry = { kind, at: nowMs(), item };
    binOf(where).push(entry);
    save();
    return () => {
      const b = binOf(where), i = b.indexOf(entry); if (i < 0) return false;
      b.splice(i, 1);
      const a = state[KIND_ARR[kind]]; if (!a.some((x) => x.id === item.id)) a.splice(Math.min(idx, a.length), 0, item);
      save(); return true;
    };
  }
  // Restore a bin entry (by kind + id) to its active list.
  function restoreFromBin(where, kind, id) {
    const b = binOf(where), i = b.findIndex((e) => e.kind === kind && e.item.id === id);
    if (i < 0) return null;
    const e = b.splice(i, 1)[0], arr = state[KIND_ARR[kind]];
    if (!arr.some((x) => x.id === id)) arr.push(e.item);
    if (kind === "task") e.item.mod = nowMs();
    if (kind === "note") e.item.updated = Date.now();
    save();
    return e;
  }
  // After something is deleted for good, clear links that pointed at it (the same rule normalise applies on load).
  function unlinkMissing() {
    const gids = new Set(state.goals.map((x) => x.id)), pids = new Set(state.projects.map((x) => x.id));
    state.archive.concat(state.trash).forEach((e) => { if (e.kind === "goal") gids.add(e.item.id); if (e.kind === "project") pids.add(e.item.id); });
    state.projects.forEach((p) => { if (p.goal && !gids.has(p.goal)) p.goal = ""; });
    state.tasks.forEach((t) => { if (t.project && !pids.has(t.project)) t.project = ""; if (t.goal && !gids.has(t.goal)) t.goal = ""; });
  }
  function deleteForever(kind, id) {
    const b = state.trash, i = b.findIndex((e) => e.kind === kind && e.item.id === id);
    if (i < 0) return false;
    b.splice(i, 1); unlinkMissing(); save(); gcImagesSoon();
    return true;
  }
  // Trash entries older than 30 days are deleted for good (checked at start, on resume and once a day).
  function purgeTrash(nowTs) {
    const cut = (nowTs || nowMs()) - BIN_DAYS * DAY, before = state.trash.length;
    state.trash = state.trash.filter((e) => e.at >= cut);
    const n = before - state.trash.length;
    if (n) { unlinkMissing(); save(); gcImagesSoon(); }
    return n;
  }
  function emptyTrash() { const n = state.trash.length; state.trash = []; unlinkMissing(); save(); gcImagesSoon(); return n; }
  const binCount = (where) => binOf(where).length;

  /* ---- Archive / Trash sheet (opened from Settings, search and toasts) ---- */
  let binMode = "archive";
  function openBin(where, q) {
    binMode = where === "trash" ? "trash" : "archive";
    $("binQ").value = q || "";
    paintBin();
    openOverlay($("binSheet"), null);
  }
  function binWhen(at) { const d = new Date(at); return d.toLocaleDateString(DLOC(), { day: "numeric", month: "short", year: d.getFullYear() === clock().getFullYear() ? undefined : "numeric" }); }
  function paintBin() {
    const tr = binMode === "trash", list = binOf(binMode), q = $("binQ").value.trim().toLowerCase();
    $("binH").textContent = tr ? "Trash" : "Archive";
    $("binHint").textContent = tr ? "Deleted items stay here for 30 days, then they're gone for good." : "Finished or parked items. Hidden from your lists; search finds them with “archived”.";
    $("binEmpty").hidden = !tr || !list.length;
    const shown = list.filter((e) => !q || (itemTitle(e.kind, e.item) + " " + (e.item.body || e.item.notes || "")).toLowerCase().indexOf(q) > -1)
      .slice().sort((a, b) => b.at - a.at);
    const groups = {};
    shown.forEach((e) => { (groups[e.kind] = groups[e.kind] || []).push(e); });
    let html = "";
    BIN_KINDS.forEach((k) => {
      const g = groups[k]; if (!g) return;
      html += '<h3 class="x-subh">' + KIND_LABEL[k] + (g.length > 1 ? "s" : "") + ' <span class="n">' + g.length + '</span></h3><ul class="x-binlist">' + g.slice(0, 300).map((e) => {
        const left = tr ? Math.max(0, BIN_DAYS - Math.floor((nowMs() - e.at) / DAY)) : 0;
        return '<li class="x-binit" data-kind="' + k + '" data-id="' + esc(e.item.id) + '"><span class="x-binit__ic" aria-hidden="true">' + KIND_ICON[k] + '</span><span class="x-binit__tx"><b>' + esc(itemTitle(k, e.item) || "Untitled") + "</b><small>" +
          (tr ? "Deleted " + binWhen(e.at) + " · " + left + (left === 1 ? " day" : " days") + " left" : "Archived " + binWhen(e.at)) + (e.item.imgs && e.item.imgs.length ? " · 🖼 " + e.item.imgs.length : "") + "</small></span>" +
          '<button type="button" class="x-btn2 x-btn2--sm" data-bin="restore">Restore</button>' +
          '<button type="button" class="x-icon x-binit__del" data-bin="' + (tr ? "forever" : "trash") + '" aria-label="' + (tr ? "Delete forever: " : "Move to Trash: ") + esc(itemTitle(k, e.item) || "Untitled") + '"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg></button></li>';
      }).join("") + "</ul>";
    });
    $("binList").innerHTML = html || '<ul class="x-list"><li class="x-empty x-empty--big"><span class="em">' + (tr ? "🗑" : "🗄") + "</span><b>" + (q ? "Nothing matches" : tr ? "Trash is empty" : "Archive is empty") + "</b>" + (q ? "Try another word." : tr ? "Deleted tasks, notes, goals and payments wait here for 30 days." : "Archive finished projects, achieved goals, old notes and done tasks to keep lists light.") + "</li></ul>";
    $("binCount").textContent = list.length ? list.length + (list.length === 1 ? " item" : " items") : "";
  }
  $("binQ").addEventListener("input", paintBin);
  $("binList").addEventListener("click", (e) => {
    const b = e.target.closest("[data-bin]"); if (!b) return;
    const li = b.closest(".x-binit"), kind = li.dataset.kind, id = li.dataset.id, a = b.dataset.bin;
    if (a === "restore") {
      const en = restoreFromBin(binMode, kind, id); if (!en) return;
      if (kind === "task" && en.item.focus && openFocus().length > 3) en.item.focus = false;
      renderAll(); paintBin(); toast("Restored " + KIND_LABEL[kind].toLowerCase());
    } else if (a === "trash") {
      const i = state.archive.findIndex((x) => x.kind === kind && x.item.id === id); if (i < 0) return;
      const en = state.archive.splice(i, 1)[0]; en.at = nowMs(); state.trash.push(en); save(); paintBin();
      toast("Moved to Trash", "Undo", () => { const j = state.trash.indexOf(en); if (j > -1) { state.trash.splice(j, 1); state.archive.push(en); save(); if (overlays.indexOf($("binSheet")) > -1) paintBin(); } });
    } else if (a === "forever") {
      if (!confirm("Delete “" + (itemTitle(kind, (state.trash.find((x) => x.kind === kind && x.item.id === id) || {}).item || {}) || "this item") + "” forever? This can't be undone.")) return;
      deleteForever(kind, id); paintBin(); toast("Deleted forever");
    }
  });
  $("binEmpty").onclick = () => {
    const n = state.trash.length; if (!n) return;
    if (!confirm("Empty the Trash? " + n + (n === 1 ? " item is" : " items are") + " deleted forever. This can't be undone.")) return;
    emptyTrash(); paintBin(); toast("Trash emptied");
  };
  $("binClose").onclick = () => closers.binSheet(false);
  closers.binSheet = (fromPop) => { closeOverlay($("binSheet"), fromPop); paintBinButtons(); };
  function paintBinButtons() {
    const a = binCount("archive"), t = binCount("trash");
    $("sArchiveBtn").innerHTML = '<span aria-hidden="true">🗄</span> Archive' + (a ? ' <span class="n">' + a + "</span>" : "");
    $("sTrashBtn").innerHTML = '<span aria-hidden="true">🗑</span> Trash' + (t ? ' <span class="n">' + t + "</span>" : "");
  }
  $("sArchiveBtn").onclick = () => openBin("archive");
  $("sTrashBtn").onclick = () => openBin("trash");

  /* ================= v7 Images in notes =================
     Images are compressed on the device (longest side ≤ 1600 px, WebP 0.8, JPEG when WebP encoding is missing)
     and kept as blobs in IndexedDB ("fikro-images"), never in localStorage. A note stores only metadata
     {id, w, h, size, type}; a 320 px thumbnail is stored next to each image (key id + "#t").
     When IndexedDB is unavailable (some private modes), images live in memory for this visit and BirdsVee says so. */
  const IMG_DB = "fikro-images", IMG_OS = "blobs", IMG_MAX = 1600, IMG_THUMB = 320, IMG_Q = 0.8;
  const memImgs = new Map();
  let idbP = null, imgBackend = "pending";
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise((res) => {
      let done = false; const fin = (v) => { if (!done) { done = true; imgBackend = v ? "indexeddb" : "memory"; res(v); } };
      try {
        if (!window.indexedDB) return fin(null);
        const r = indexedDB.open(IMG_DB, 1);
        r.onupgradeneeded = () => { try { r.result.createObjectStore(IMG_OS); } catch (e) {} };
        r.onsuccess = () => fin(r.result); r.onerror = () => fin(null); r.onblocked = () => fin(null);
        setTimeout(() => fin(null), 4000);
      } catch (e) { fin(null); }
    });
    return idbP;
  }
  function idbReq(mode, fn) {
    return idb().then((db) => {
      if (!db) { const r = fn(null); return r && typeof r === "object" && "result" in r ? r.result : undefined; }
      return new Promise((res, rej) => {
        try { const tx = db.transaction(IMG_OS, mode), os = tx.objectStore(IMG_OS), r = fn(os); tx.oncomplete = () => res(r && "result" in r ? r.result : undefined); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }
        catch (e) { rej(e); }
      });
    });
  }
  const imgPut = (k, blob) => idbReq("readwrite", (os) => (os ? os.put(blob, k) : (memImgs.set(k, blob), null)));
  const imgGet = (k) => idbReq("readonly", (os) => (os ? os.get(k) : { result: memImgs.get(k) }));
  const imgDel = (k) => idbReq("readwrite", (os) => (os ? os.delete(k) : (memImgs.delete(k), null)));
  const imgKeys = () => idbReq("readonly", (os) => (os ? os.getAllKeys() : { result: Array.from(memImgs.keys()) }));
  const newImgId = () => "img-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Decode → scale → encode. Without canvas support (very old browsers, test DOMs) the original file is kept.
  function decodeImg(blob) {
    if (window.createImageBitmap) return createImageBitmap(blob, { imageOrientation: "from-image" }).catch(() => createImageBitmap(blob));
    return new Promise((res, rej) => { const u = URL.createObjectURL(blob), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = (e) => { URL.revokeObjectURL(u); rej(e); }; im.src = u; });
  }
  function encode(src, w, h, max, q) {
    const s = Math.min(1, max / Math.max(w, h)), W = Math.max(1, Math.round(w * s)), H = Math.max(1, Math.round(h * s));
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const cx = c.getContext && c.getContext("2d"); if (!cx) return Promise.resolve(null);
    cx.drawImage(src, 0, 0, W, H);
    const toB = (type) => new Promise((res) => { try { c.toBlob((b) => res(b), type, q); } catch (e) { res(null); } });
    return toB("image/webp").then((b) => (b && b.type === "image/webp" ? b : toB("image/jpeg"))).then((b) => (b ? { blob: b, w: W, h: H } : null));
  }
  let canEnc = null;
  function canEncode() {
    if (canEnc === null) { try { const c = document.createElement("canvas"); canEnc = !!(c.getContext && c.getContext("2d") && c.toBlob); } catch (e) { canEnc = false; } }
    return canEnc;
  }
  const withTimeout = (p, ms) => Promise.race([p, new Promise((res, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
  function compressImage(file) {
    if (!canEncode()) return Promise.resolve({ blob: file, thumb: file, w: 0, h: 0, type: file.type || "image/jpeg" });
    return withTimeout(decodeImg(file), 8000).then((src) => {
      const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
      return Promise.all([encode(src, w, h, IMG_MAX, IMG_Q), encode(src, w, h, IMG_THUMB, 0.7)]).then(([full, th]) => {
        try { if (src.close) src.close(); } catch (e) {}
        if (!full) throw new Error("no-canvas");
        // Keep the original if re-encoding made a small image bigger.
        const keepOrig = file.size && file.size <= full.blob.size && w <= IMG_MAX && h <= IMG_MAX && /^image\/(jpeg|webp|png)$/.test(file.type);
        return { blob: keepOrig ? file : full.blob, thumb: th ? th.blob : full.blob, w: keepOrig ? w : full.w, h: keepOrig ? h : full.h, type: keepOrig ? file.type : full.blob.type };
      });
    }).catch(() => ({ blob: file, thumb: file, w: 0, h: 0, type: file.type || "image/jpeg" }));
  }
  // Attach images (File/Blob list) to a note. Resolves with the metadata added.
  function attachImages(note, files) {
    const list = Array.from(files || []).filter((f) => f && /^image\//.test(f.type || "")).slice(0, 24 - (note.imgs || []).length);
    if (!list.length) return Promise.resolve([]);
    return list.reduce((p, f) => p.then((acc) => compressImage(f).then((r) => {
      const id = newImgId(), meta = { id, w: r.w, h: r.h, size: r.blob.size || 0, type: /^image\/(webp|jpeg|png|gif)$/.test(r.type) ? r.type : "image/jpeg" };
      return imgPut(id, r.blob).then(() => imgPut(id + "#t", r.thumb)).then(() => { acc.push(meta); return acc; });
    })), Promise.resolve([])).then((metas) => {
      if (metas.length) { note.imgs = (note.imgs || []).concat(metas); note.updated = Date.now(); save(); renderAll(); }
      return metas;
    });
  }
  // Object URLs for thumbnails / full images (cached; revoked when an image is removed for good).
  const imgUrls = new Map();
  function imgUrl(id, thumb) {
    const k = thumb ? id + "#t" : id;
    if (imgUrls.has(k)) return Promise.resolve(imgUrls.get(k));
    return imgGet(k).then((b) => { if (!b && thumb) return imgUrl(id, false); if (!b) return ""; const u = URL.createObjectURL(b); imgUrls.set(k, u); return u; }).catch(() => "");
  }
  function hydrateImgs(root) {
    $$("img[data-img]:not([src])", root).forEach((im) => { const id = im.dataset.img; imgUrl(id, im.dataset.full !== "1").then((u) => { if (u) { im.decoding = "async"; im.src = u; } }); });
  }
  // Every image id still referenced by a note (active, archived or in the Trash).
  function referencedImgs() {
    const ids = new Set();
    const add = (n) => (n.imgs || []).forEach((x) => ids.add(x.id));
    state.notes.forEach(add);
    state.archive.concat(state.trash).forEach((e) => { if (e.kind === "note") add(e.item); });
    return ids;
  }
  // Remove blobs no note references any more (after purge, empty trash, delete forever, replace import).
  function gcImages() {
    const keep = referencedImgs();
    return imgKeys().then((keys) => Promise.all((keys || []).filter((k) => !keep.has(String(k).replace(/#t$/, ""))).map((k) => {
      const u = imgUrls.get(String(k)); if (u) { try { URL.revokeObjectURL(u); } catch (e) {} imgUrls.delete(String(k)); }
      return imgDel(k);
    })).then((r) => r.length)).catch(() => 0);
  }
  let gcT = 0;
  function gcImagesSoon() { clearTimeout(gcT); gcT = setTimeout(gcImages, 1500); }
  function imgStats() {
    let n = 0, bytes = 0; const keep = referencedImgs();
    const count = (x) => { if (keep.has(x.id)) { n++; bytes += x.size || 0; keep.delete(x.id); } };
    state.notes.forEach((m) => (m.imgs || []).forEach(count));
    state.archive.concat(state.trash).forEach((e) => { if (e.kind === "note") (e.item.imgs || []).forEach(count); });
    return { n, bytes };
  }
  const fmtBytes = (b) => (b >= 1048576 ? (b / 1048576).toFixed(b >= 10485760 ? 0 : 1) + " MB" : b >= 1024 ? Math.round(b / 1024) + " KB" : b + " B");
  function blobToDataUrl(b) { return new Promise((res) => { try { const r = new FileReader(); r.onload = () => res(String(r.result || "")); r.onerror = () => res(""); r.readAsDataURL(b); } catch (e) { res(""); } }); }
  function dataUrlToBlob(u) {
    const m = /^data:(image\/(?:webp|jpeg|png|gif));base64,([A-Za-z0-9+/=]+)$/.exec(String(u || "")); if (!m) return null;
    try { const bin = atob(m[2]), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: m[1] }); } catch (e) { return null; }
  }
  // Export: every referenced image as a data URL (full size only; thumbnails are rebuilt on import).
  function exportImages() {
    const ids = Array.from(referencedImgs()), out = {};
    return ids.reduce((p, id) => p.then(() => imgGet(id).then((b) => (b ? blobToDataUrl(b) : "")).then((u) => { if (u) out[id] = u; })), Promise.resolve()).then(() => out);
  }
  function importImages(map) {
    if (!map || typeof map !== "object") return Promise.resolve(0);
    const keys = Object.keys(map).filter((k) => IMG_ID_RE.test(k)); let n = 0;
    return keys.reduce((p, id) => p.then(() => {
      const b = dataUrlToBlob(map[id]); if (!b) return;
      return compressThumb(b).then((th) => imgPut(id, b).then(() => imgPut(id + "#t", th))).then(() => { n++; });
    }), Promise.resolve()).then(() => n);
  }
  function compressThumb(b) { if (!canEncode()) return Promise.resolve(b); return withTimeout(decodeImg(b), 8000).then((src) => encode(src, src.width || src.naturalWidth, src.height || src.naturalHeight, IMG_THUMB, 0.7)).then((r) => (r ? r.blob : b)).catch(() => b); }
  // Storage: usage estimate + persistence (asked once at start; a button retries).
  let persisted = null;
  function checkPersist() { try { if (navigator.storage && navigator.storage.persisted) return navigator.storage.persisted().then((p) => { persisted = p; return p; }); } catch (e) {} return Promise.resolve(null); }
  function askPersist() { try { if (navigator.storage && navigator.storage.persist) return navigator.storage.persist().then((p) => { persisted = p; return p; }); } catch (e) {} return Promise.resolve(null); }
  function paintStorage() {
    const s = imgStats(), el = $("sStorage");
    let line = "Images: " + (s.n ? s.n + " · " + fmtBytes(s.bytes) : "none") + (imgBackend === "memory" ? " (kept only for this visit: this browser blocks IndexedDB)" : "");
    el.textContent = line;
    try {
      if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then((e) => { if (e && e.usage != null) el.textContent = line + " · BirdsVee uses " + fmtBytes(e.usage) + (e.quota ? " of " + fmtBytes(e.quota) + " available" : ""); }).catch(() => {});
    } catch (e) {}
    checkPersist().then((p) => {
      $("sPersist").hidden = p !== false;
      $("sPersistTxt").textContent = p === true ? "✓ Storage is persistent: the browser won't clear BirdsVee to free space." : p === false ? "The browser may clear storage when space runs low." : "";
    });
  }
  $("sPersist").onclick = () => askPersist().then((p) => { paintStorage(); toast(p ? "Storage is now persistent" : "The browser declined. Installing BirdsVee usually helps."); });

  /* ---- Editor: add images (picker / camera / paste), thumbnails, remove ---- */
  function edImgsPaint() {
    const n = editing, list = (n && n.imgs) || [];
    $("edImgs").hidden = !list.length;
    $("edImgs").innerHTML = list.map((x, i) => '<li><button type="button" class="x-thumb" data-view="' + i + '" aria-label="Open image ' + (i + 1) + " of " + list.length + '"><img data-img="' + esc(x.id) + '" alt="" width="72" height="72" /></button><button type="button" class="x-thumb__x" data-rmimg="' + esc(x.id) + '" aria-label="Remove image ' + (i + 1) + '"><span aria-hidden="true">✕</span></button></li>').join("");
    hydrateImgs($("edImgs"));
  }
  function edAttach(files) {
    if (!editing) commitEditor(true);
    if (!editing) { editing = { id: uid(), title: $("edTitle").value.trim(), label: cleanLabel($("edLabel").value), body: $("edBody").value, color: edColor, pinned: edPinned, updated: Date.now() }; state.notes.push(editing); createdThisSession = true; save(); }
    const n = editing; $("edStatus").textContent = "Adding image…";
    return attachImages(n, files).then((m) => {
      if (editing === n) { edImgsPaint(); edStatus(false); }
      if (m.length) { renderNotes(); toast(m.length === 1 ? "Image added" : m.length + " images added"); }
      else toast("That isn't an image BirdsVee can add");
      return m;
    });
  }
  $("edImg").onclick = () => $("edFile").click();
  $("edFile").onchange = function () { const f = Array.from(this.files || []); this.value = ""; if (f.length) edAttach(f); };
  $("editor").addEventListener("paste", (e) => {
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []).filter((it) => it.kind === "file" && /^image\//.test(it.type));
    if (!items.length) return;
    e.preventDefault();
    edAttach(items.map((it) => it.getAsFile()).filter(Boolean));
  });
  $("edImgs").onclick = (e) => {
    const rm = e.target.closest("[data-rmimg]");
    if (rm && editing) { removeNoteImage(editing, rm.dataset.rmimg); return; }
    const v = e.target.closest("[data-view]"); if (v && editing) openViewer(editing, +v.dataset.view);
  };
  function removeNoteImage(n, id) {
    const i = (n.imgs || []).findIndex((x) => x.id === id); if (i < 0) return;
    const meta = n.imgs.splice(i, 1)[0]; if (!n.imgs.length) delete n.imgs;
    n.updated = Date.now(); save(); renderNotes(); if (editing === n) edImgsPaint();
    toast("Image removed", "Undo", () => { n.imgs = n.imgs || []; if (!n.imgs.some((x) => x.id === id)) n.imgs.splice(Math.min(i, n.imgs.length), 0, meta); save(); renderNotes(); if (editing === n) edImgsPaint(); if (viewer.note === n) paintViewer(); });
    gcImagesSoon();
  }

  /* ---- Full-screen viewer ---- */
  const viewer = { note: null, i: 0 };
  function openViewer(n, i) { viewer.note = n; viewer.i = Math.max(0, Math.min(i || 0, (n.imgs || []).length - 1)); openOverlay($("imgViewer"), $("ivClose")); paintViewer(); }
  function paintViewer() {
    const n = viewer.note, list = (n && n.imgs) || [];
    if (!list.length) { closeOverlay($("imgViewer"), false); return; }
    if (viewer.i >= list.length) viewer.i = list.length - 1;
    const x = list[viewer.i];
    $("ivCount").textContent = list.length > 1 ? viewer.i + 1 + " / " + list.length : "";
    $("ivPrev").hidden = $("ivNext").hidden = list.length < 2;
    const im = $("ivImg"); im.removeAttribute("src"); im.alt = (n.title || "Note") + ", image " + (viewer.i + 1) + " of " + list.length;
    imgUrl(x.id, false).then((u) => { if (u && viewer.note === n && n.imgs && n.imgs[viewer.i] === x) im.src = u; });
  }
  $("ivClose").onclick = () => closeOverlay($("imgViewer"), false);
  $("ivPrev").onclick = () => { const L = (viewer.note.imgs || []).length; viewer.i = (viewer.i - 1 + L) % L; paintViewer(); };
  $("ivNext").onclick = () => { const L = (viewer.note.imgs || []).length; viewer.i = (viewer.i + 1) % L; paintViewer(); };
  $("ivDel").onclick = () => { const n = viewer.note, x = n && n.imgs && n.imgs[viewer.i]; if (x) { removeNoteImage(n, x.id); paintViewer(); } };
  $("imgViewer").addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") $("ivPrev").click(); else if (e.key === "ArrowRight") $("ivNext").click(); });

  /* ================= v7 Renewals & Payments (Reminders tab) =================
     A payment has a due date and a cycle (monthly, quarterly, every 6 months, yearly, every N days, one-time).
     "Mark paid" logs a history entry and moves the due date one cycle on, keeping the anchor day for month-based
     cycles (31st → 28/29 Feb → 31 Mar). Status: overdue (due before today), due soon (within its reminder window),
     upcoming, or paid (one-time, settled). Amounts are per currency (default BDT ৳); totals never mix currencies. */
  const findBill = (id) => state.bills.find((b) => b.id === id);
  function addMonthsAnchor(isoDay, n, anchor) {
    const d = fromIso(isoDay), y = d.getFullYear(), m = d.getMonth() + n;
    const ym = new Date(y, m, 1);
    return iso(new Date(ym.getFullYear(), ym.getMonth(), Math.min(anchor, daysInMonth(ym.getFullYear(), ym.getMonth()))));
  }
  // The due date one cycle after `from` (default: the bill's current due date).
  function billNext(b, from) {
    const f = from || b.due;
    if (b.rec === "custom") return addDays(f, b.every || 30);
    const mo = BILL_MONTHS[b.rec]; if (!mo) return f;
    return addMonthsAnchor(f, mo, b.anchor || +f.slice(8));
  }
  function billStatus(b, T) {
    T = T || todayIso();
    if (b.paid) return "paid";
    const days = daysBetween(T, b.due);
    return days < 0 ? "overdue" : days <= (b.lead == null ? 3 : b.lead) ? "soon" : "upcoming";
  }
  const B_STATUS_LABEL = { overdue: "Overdue", soon: "Due soon", upcoming: "Upcoming", paid: "Paid" };
  function fmtMoney(n, cur) {
    const s = CUR_SYM[cur] || cur + " ", v = Math.round(n * 100) / 100;
    return s + v.toLocaleString(cur === "BDT" || cur === "INR" ? "en-IN" : "en-US", { maximumFractionDigits: 2, minimumFractionDigits: v % 1 ? 2 : 0 });
  }
  // Totals read in whole units (৳1,02,442), small amounts keep their cents ($12.99).
  function sumsText(map) { const ks = Object.keys(map).filter((k) => map[k] > 0).sort((a, b) => CURRENCIES.indexOf(a) - CURRENCIES.indexOf(b)); return ks.length ? ks.map((k) => fmtMoney(map[k] >= 100 ? Math.round(map[k]) : map[k], k)).join(" + ") : fmtMoney(0, "BDT"); }
  const addTo = (map, cur, n) => { map[cur] = (map[cur] || 0) + n; };
  function relDays(d, T) { const n = daysBetween(T, d); return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n > 0 ? "in " + n + " days" : -n + " days ago"; }
  // Monthly equivalent of a recurring payment.
  function monthlyEq(b) { if (b.rec === "once" || b.paid) return 0; return b.rec === "custom" ? (b.amount * 30.4375) / (b.every || 30) : b.amount / BILL_MONTHS[b.rec]; }
  function billSummary(T) {
    T = T || todayIso();
    const wkEnd = addDays(T, 6), mk = T.slice(0, 7), week = {}, month = {}, mEq = {}, paidMonth = {};
    let weekN = 0, overdue = 0;
    state.bills.forEach((b) => {
      const st = billStatus(b, T);
      if (st === "overdue") overdue++;
      if (!b.paid && b.due <= wkEnd && b.due >= T) { weekN++; addTo(week, b.cur, b.amount); }
      // This month: every cycle falling due in this calendar month (unpaid), plus payments already logged for it.
      if (!b.paid) { let d = b.due, guard = 0; while (d.slice(0, 7) <= mk && guard++ < 400) { if (d.slice(0, 7) === mk) addTo(month, b.cur, b.amount); if (b.rec === "once") break; d = billNext(b, d); } }
      b.history.forEach((h) => { if (h.due.slice(0, 7) === mk) { addTo(month, h.cur, h.amount); addTo(paidMonth, h.cur, h.amount); } });
      const eq = monthlyEq(b); if (eq) addTo(mEq, b.cur, eq);
    });
    return { weekN, week, month, paidMonth, overdue, mEq };
  }
  // Mark one cycle paid. Returns an undo function.
  function markPaid(b) {
    const before = JSON.stringify(b);
    b.history.push({ at: nowMs(), due: b.due, amount: b.amount, cur: b.cur });
    if (b.history.length > 120) b.history = b.history.slice(-120);
    if (b.rec === "once") b.paid = true; else b.due = billNext(b);
    b.mod = nowMs(); primeBill(b); save();
    return () => { const o = JSON.parse(before); Object.keys(b).forEach((k) => { delete b[k]; }); Object.assign(b, normBill(o)); save(); };
  }
  function payBill(b) {
    const undo = markPaid(b); vibrate(12);
    renderAll();
    toast(b.paid ? "Paid ✓ " + b.name : "Paid ✓ · next due " + fmtDue(b.due, todayIso()), "Undo", () => { undo(); renderAll(); toast("Payment undone"); });
  }
  // In-app reminder fires once per due date, when the reminder window opens; past windows are not announced late.
  // A payment saved (or advanced) while already inside its window is not announced again: the user is looking at it.
  function primeBill(b) { if (b.paid) { delete b.reminded; return; } if (daysBetween(todayIso(), b.due) <= b.lead) b.reminded = b.due; else delete b.reminded; }
  function checkBillReminders() {
    const T = todayIso(), fired = [];
    state.bills.forEach((b) => { if (b.paid || b.reminded === b.due) return; const n = daysBetween(T, b.due); if (n <= b.lead && n >= 0) { b.reminded = b.due; fired.push(b); } });
    if (!fired.length) return [];
    save();
    fired.forEach((b) => {
      try {
        if ("Notification" in window && Notification.permission === "granted") {
          const title = "BirdsVee: " + b.name + " " + fmtMoney(b.amount, b.cur), opts = { body: "Due " + fmtDue(b.due, T) + (b.auto ? " · auto-renews" : ""), tag: "fikro-bill-" + b.id, icon: "icons/icon-192-g.png" };
          new Notification(title, opts);
        }
      } catch (e) {}
    });
    return fired;
  }
  // Calendar: an all-day event on the due date with an alert N days before at 9 am, repeating with the cycle.
  function billRrule(b) {
    if (b.rec === "once") return "";
    if (b.rec === "custom") return "FREQ=DAILY;INTERVAL=" + (b.every || 30);
    const mo = BILL_MONTHS[b.rec], a = b.anchor || +b.due.slice(8);
    let r = "FREQ=MONTHLY" + (mo > 1 ? ";INTERVAL=" + mo : "");
    if (a > 28) { const days = []; for (let d = 28; d <= a; d++) days.push(d); r += ";BYMONTHDAY=" + days.join(",") + ";BYSETPOS=-1"; } // month-end anchor
    return r;
  }
  const dstamp = (d) => d.replace(/-/g, "");
  function billDetails(b) { return [fmtMoney(b.amount, b.cur) + " · " + BILL_CAT_LABEL[b.cat] + " · " + BILL_REC_LABEL[b.rec].replace("N", b.every), b.method, b.auto ? "Auto-renews" : "", b.url, "From BirdsVee"].filter(Boolean).join("\n"); }
  function billIcs(b, now) {
    const lead = b.lead || 0, trig = lead > 0 ? "-P" + (lead - 1) + "DT15H" : "PT9H";
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BirdsVee//Payments//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:" + b.id + "-" + b.due + "@fikro", "DTSTAMP:" + utcStamp(now || new Date()), "DTSTART;VALUE=DATE:" + dstamp(b.due), "DTEND;VALUE=DATE:" + dstamp(addDays(b.due, 1)),
      "SUMMARY:" + icsText("💳 " + b.name + " " + fmtMoney(b.amount, b.cur)), "DESCRIPTION:" + icsText(billDetails(b))];
    const rr = billRrule(b); if (rr) L.push("RRULE:" + rr);
    L.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText(b.name + " due"), "TRIGGER:" + trig, "END:VALARM", "END:VEVENT", "END:VCALENDAR");
    return L.map(icsFold).join("\r\n") + "\r\n";
  }
  function billGcal(b) {
    const rr = billRrule(b);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("💳 " + b.name + " " + fmtMoney(b.amount, b.cur)) +
      "&dates=" + dstamp(b.due) + "/" + dstamp(addDays(b.due, 1)) + "&details=" + encodeURIComponent(billDetails(b)) + "&ctz=" + APP_TZ + (rr ? "&recur=" + encodeURIComponent("RRULE:" + rr) : "");
  }
  function downloadBillIcs(b) {
    const blob = new Blob([billIcs(b)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "birdsvee-" + (b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "payment") + ".ics";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---- Reminders tab: payments summary + list, timed task reminders, prayer times ---- */
  const B_ORDER = ["overdue", "soon", "upcoming", "paid"];
  function billRowHTML(b, T) {
    const st = billStatus(b, T);
    const meta = [st === "paid" ? "Paid " + (b.history.length ? fmtDue(b.history[b.history.length - 1].due, T) : "") : "Due " + fmtDue(b.due, T) + " · " + relDays(b.due, T), BILL_REC_LABEL[b.rec].replace("N", b.every)];
    if (b.auto) meta.push("Auto-renews");
    return '<li class="x-bill x-bill--' + st + '" data-bill="' + esc(b.id) + '"><button type="button" class="x-bill__main" data-bact="open"><span class="x-bill__ic" aria-hidden="true">' + BILL_CAT_ICON[b.cat] + '</span><span class="x-bill__tx"><b>' + esc(b.name) + "</b><small>" + esc(meta.join(" · ")) + '</small></span><span class="x-bill__amt">' + esc(fmtMoney(b.amount, b.cur)) + "</span></button>" +
      (st === "paid" ? "" : '<button type="button" class="x-bill__pay" data-bact="pay" aria-label="Mark paid: ' + esc(b.name) + '">Paid</button>') + "</li>";
  }
  function renderReminders() {
    dirty.reminders = false;
    const now = clock(), T = iso(now), s = billSummary(T);
    const bills = state.bills.slice().sort((a, b) => B_ORDER.indexOf(billStatus(a, T)) - B_ORDER.indexOf(billStatus(b, T)) || a.due.localeCompare(b.due) || a.name.localeCompare(b.name));
    let html = "";
    // Summary
    html += '<div class="x-bsum" role="group" aria-label="Payments summary">' +
      '<div class="x-bsum__t"><small>Due this week</small><b>' + s.weekN + "</b><span>" + esc(s.weekN ? sumsText(s.week) : "Nothing due") + "</span></div>" +
      '<div class="x-bsum__t"><small>This month</small><b>' + esc(sumsText(s.month)) + "</b><span>" + esc(Object.keys(s.paidMonth).length ? sumsText(s.paidMonth) + " paid" : "None paid yet") + "</span></div>" +
      '<div class="x-bsum__t' + (s.overdue ? " is-late" : " is-zero") + '"><small>Overdue</small><b>' + s.overdue + "</b><span>" + (s.overdue ? "Pay or reschedule" : "All on time ✓") + "</span></div>" +
      '<div class="x-bsum__t"><small>Monthly, all recurring</small><b>' + esc(sumsText(s.mEq)) + "</b><span>" + state.bills.filter((b) => b.rec !== "once").length + " recurring</span></div></div>";
    // Payments
    html += '<section class="x-sec"><h2 class="x-sec__h"><b>💳 Renewals &amp; payments</b><span class="n">' + bills.filter((b) => !b.paid).length + '</span><button type="button" class="x-link" data-bact="new">Add</button></h2>';
    if (!bills.length) html += '<ul class="x-list"><li class="x-empty x-empty--big"><span class="em">💳</span><b>Track rent, bills and renewals</b>Add a payment and BirdsVee reminds you before it\'s due, logs each payment and moves to the next date.<button type="button" class="x-go" data-bact="new" style="margin-top:12px">Add a payment</button></li></ul>';
    else {
      B_ORDER.forEach((st) => {
        const g = bills.filter((b) => billStatus(b, T) === st); if (!g.length) return;
        html += '<h3 class="x-subh x-bgrp x-bgrp--' + st + '">' + B_STATUS_LABEL[st] + ' <span class="n">' + g.length + '</span></h3><ul class="x-bills">' + g.map((b) => billRowHTML(b, T)).join("") + "</ul>";
      });
    }
    html += "</section>";
    // Timed task reminders (next 14 days)
    const end = addDays(T, 14), timed = state.tasks.filter((t) => !t.done && t.time && t.due && t.due >= T && t.due <= end).sort((a, b) => (a.due + a.time).localeCompare(b.due + b.time));
    html += '<section class="x-sec"><h2 class="x-sec__h"><b>⏰ Task reminders</b><span class="n">' + timed.length + "</span></h2>";
    if (!timed.length) html += '<ul class="x-list"><li class="x-empty"><b>No timed tasks in the next 2 weeks</b>Give a task a time (e.g. “Call Abba 5pm”) and it shows up here with its reminder.</li></ul>';
    else {
      let last = "";
      timed.slice(0, 60).forEach((t) => {
        if (t.due !== last) { if (last) html += "</ul>"; last = t.due; html += '<p class="x-day">' + esc(fmtDue(t.due, T)) + " · " + fmtD(t.due, { day: "numeric", month: "short" }) + '</p><ul class="x-list js-tasks">'; }
        html += taskHTML(t, T, { noDate: true, bell: true });
      });
      html += "</ul>";
    }
    html += '<p class="x-hint" hidden>Alerts fire while BirdsVee is open. Add a task or payment to your calendar for reminders when it\'s closed.</p></section>';
    // Prayer times
    if (settings.prayer) {
      const dk = dhakaNow(now), pt = prayerTimes(iso(dk), { shafi: settings.asr === "shafi" }), np = nextPrayer(now);
      html += '<section class="x-sec"><h2 class="x-sec__h"><b>🕌 Prayer times · Dhaka</b><span class="n">' + (offDhaka(now) ? "Now in Dhaka " + fmtTime(pad(dk.getHours()) + ":" + pad(dk.getMinutes())) : "") + '</span></h2><div class="x-card x-prayers"><ul>' +
        ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"].map((n) => '<li class="' + (n === np.name && !np.tomorrow ? "is-next" : "") + '"><span>' + n + (n === np.name && !np.tomorrow ? " · next" : "") + "</span><b>" + fmtTime(pt[n]) + "</b></li>").join("") +
        '</ul><p class="x-hint">Calculated on the device (Islamic Foundation 18°, ' + (settings.asr === "shafi" ? "Shafiʿi" : "Hanafi") + " Asr). Approximate; follow your local mosque.</p></div></section>";
    }
    $("remWrap").innerHTML = html;
    const due = state.bills.filter((b) => { const st = billStatus(b, T); return st === "overdue" || st === "soon"; }).length;
    $("remCount").textContent = state.bills.length ? due + " due soon" : "";
    renderBillBadge(T);
  }
  function renderBillBadge(T) { const n = state.bills.filter((b) => billStatus(b, T || todayIso()) === "overdue").length; $("billBadge").setAttribute("data-n", n); appBadge(T || todayIso()); }
  $("remWrap").addEventListener("click", (e) => {
    const b = e.target.closest("[data-bact]"); if (!b) return;
    const a = b.dataset.bact;
    if (a === "new") { openBillSheet(null); return; }
    const li = b.closest("[data-bill]"), bill = li && findBill(li.dataset.bill); if (!bill) return;
    if (a === "pay") payBill(bill); else openBillSheet(bill);
  });

  /* ---- Today: one compact line for payments due soon / overdue ---- */
  function renderBillLine(now) {
    const T = iso(now), el = $("billLine");
    const due = state.bills.filter((b) => { const st = billStatus(b, T); return st === "overdue" || st === "soon"; }).sort((a, b) => a.due.localeCompare(b.due));
    if (!due.length) { el.hidden = true; el.innerHTML = ""; return; }
    const b = due[0], late = billStatus(b, T) === "overdue";
    el.hidden = false;
    el.className = "x-billline" + (late ? " is-late" : "");
    el.innerHTML = '<span class="x-deen__ic" aria-hidden="true">💳</span><span class="x-deen__tx"><b>' + esc(b.name) + " " + esc(fmtMoney(b.amount, b.cur)) + " · " + (late ? "overdue" : "due " + relDays(b.due, T)) + "</b><small>" + (due.length > 1 ? "+" + (due.length - 1) + " more due soon" : "") + "</small></span>";
  }
  $("billLine").onclick = () => showTab("reminders");

  /* ---- Payment sheet ---- */
  let editingBill = null;
  $("bCat").innerHTML = BILL_CATS.map((c) => '<option value="' + c + '">' + BILL_CAT_ICON[c] + " " + BILL_CAT_LABEL[c] + "</option>").join("");
  $("bCur").innerHTML = CURRENCIES.map((c) => '<option value="' + c + '">' + c + (c === "BDT" ? " ৳" : "") + "</option>").join("");
  $("bRec").innerHTML = BILL_REC.map((r) => '<option value="' + r + '">' + BILL_REC_LABEL[r] + "</option>").join("");
  function billFromSheet() {
    const b = editingBill || {};
    return normBill(Object.assign({}, b, {
      name: $("bName").value, cat: $("bCat").value, amount: $("bAmount").value, cur: $("bCur").value, due: $("bDue").value || todayIso(),
      rec: $("bRec").value, every: $("bEvery").value, lead: $("bLead").value, method: $("bMethod").value, auto: $("bAuto").checked, url: /^https?:\/\//i.test($("bUrl").value.trim()) ? $("bUrl").value.trim().replace(/^http:/i, "https:") : $("bUrl").value.trim() ? "https://" + $("bUrl").value.trim() : "",
      anchor: b.id && b.due === $("bDue").value ? b.anchor : +($("bDue").value || todayIso()).slice(8)
    }));
  }
  function syncBillSheet() {
    $("bEveryRow").hidden = $("bRec").value !== "custom";
    const s = billFromSheet(), ok = !!s.name;
    $("bGcal").href = ok ? billGcal(s) : "#";
    $("bCalRow").hidden = !ok;
  }
  ["bName", "bAmount", "bCur", "bDue", "bRec", "bEvery", "bLead", "bCat"].forEach((id) => { $(id).addEventListener("input", syncBillSheet); $(id).addEventListener("change", syncBillSheet); });
  function openBillSheet(b, preset) {
    editingBill = b; preset = preset || {};
    const v = b || normBill(Object.assign({ name: "x", due: addDays(todayIso(), 7) }, preset));
    $("bsH").textContent = b ? "Edit payment" : "New payment";
    $("bName").value = b ? b.name : preset.name || ""; $("bCat").value = v.cat; $("bAmount").value = v.amount || ""; $("bCur").value = v.cur;
    $("bDue").value = v.due; $("bRec").value = v.rec; $("bEvery").value = v.every; $("bLead").value = String(v.lead); $("bMethod").value = v.method; $("bAuto").checked = v.auto; $("bUrl").value = v.url;
    $("bPaid").hidden = !b || !!b.paid; $("bDel").hidden = !b;
    const h = b ? b.history.slice(-6).reverse() : [];
    $("bHist").hidden = !h.length;
    $("bHistList").innerHTML = h.map((x) => "<li><span>" + esc(fmtD(x.due, { day: "numeric", month: "short", year: "numeric" })) + "</span><b>" + esc(fmtMoney(x.amount, x.cur)) + "</b><small>paid " + esc(new Date(x.at).toLocaleDateString(DLOC(), { day: "numeric", month: "short" })) + "</small></li>").join("");
    syncBillSheet();
    openOverlay($("billSheet"), null);
    if (!b) { try { $("bName").focus({ preventScroll: true }); } catch (e) {} }
  }
  function saveBillSheet() {
    const n = billFromSheet();
    if (!n.name) { $("bName").focus(); toast("A payment needs a name"); return null; }
    const isNew = !editingBill;
    if (isNew) { state.bills.push(n); primeBill(n); }
    else { Object.assign(editingBill, n, { mod: nowMs() }); primeBill(editingBill); }
    const b = isNew ? n : editingBill;
    save(); editingBill = null; closeOverlay($("billSheet"), false); renderAll();
    toast(isNew ? "Payment added 💳" : "Payment updated");
    return b;
  }
  closers.billSheet = (fromPop) => { editingBill = null; closeOverlay($("billSheet"), fromPop); };
  $("bSave").onclick = saveBillSheet;
  $("bCancel").onclick = () => closers.billSheet(false);
  $("bPaid").onclick = () => { const b = editingBill; if (!b) return; closers.billSheet(false); payBill(b); };
  $("bDel").onclick = () => {
    const b = editingBill; if (!b) return;
    closers.billSheet(false);
    const undo = toBin("bill", b, "trash"); renderAll();
    toast("Moved to Trash", "Undo", () => { undo(); renderAll(); toast("Payment restored"); }, 5000);
  };
  $("bIcs").onclick = () => { const s = billFromSheet(); if (s.name) { downloadBillIcs(s); toast("Calendar file downloaded. Open it to add the reminder."); } };
  $("bGcal").addEventListener("click", (e) => { syncBillSheet(); if ($("bGcal").getAttribute("href") === "#") e.preventDefault(); });

  /* ================= v7 Smart quick-add suggestions (deterministic, no AI) =================
     1) Verb chips when a quick-add box is focused and empty: tapping inserts a prefix and pre-sets a category,
        icon and priority (To meet / To attend also offer times).
     2) Autocomplete while typing: recent + frequent task titles, people named in past tasks ("call Rahim"),
        #categories and +projects. Ranked by frequency, then recency, then A–Z. At most 5, arrow keys / Tab / tap. */
  const VERBS = [
    { k: "buy", label: "To buy", prefix: "Buy ", icon: "🛒", tag: "Personal" },
    { k: "pay", label: "To pay", prefix: "Pay ", icon: "💳", tag: "Finance", pri: "p2" },
    { k: "followup", label: "To follow up", prefix: "Follow up with ", icon: "↩️", pri: "p2" },
    { k: "do", label: "To do", prefix: "", icon: "✅" },
    { k: "meet", label: "To meet", prefix: "Meet ", icon: "🤝", askTime: true },
    { k: "attend", label: "To attend", prefix: "Attend ", icon: "📍", askTime: true },
    { k: "call", label: "To call", prefix: "Call ", icon: "📞" },
    { k: "reply", label: "To reply", prefix: "Reply to ", icon: "✉️" },
    { k: "send", label: "To send", prefix: "Send ", icon: "💸", tag: "Finance" },
    { k: "read", label: "To read", prefix: "Read ", icon: "📖", tag: "Learning" },
    { k: "book", label: "To book", prefix: "Book ", icon: "🎟️" }
  ];
  const VERB = {}; VERBS.forEach((v) => { VERB[v.k] = v; });
  const FOLLOWUPS = { followup: 1, call: 1, reply: 1 };
  const VERB_RE = /^(buy|pay|follow[\s-]?up(?:\s+with)?|meet|attend|call|ring|phone|reply(?:\s+to)?|email|text|message|send|read|book)\b/i;
  const VERB_OF = { ring: "call", phone: "call", email: "reply", text: "reply", message: "reply" };
  // Which verb a title starts with ("Call Rahim" → call). Only sets the icon / follow-up kind, never the category.
  function verbOf(title) {
    const m = VERB_RE.exec(String(title || "").trim()); if (!m) return "";
    const w = m[1].toLowerCase().replace(/[\s-]+/g, " ");
    if (w.indexOf("follow") === 0) return "followup";
    if (w.indexOf("reply") === 0) return "reply";
    return VERB_OF[w] || w;
  }
  const WHEN_CHIPS = [["9 am", " at 9am"], ["12 pm", " at 12pm"], ["3 pm", " at 3pm"], ["5 pm", " at 5pm"], ["8 pm", " at 8pm"], ["Tomorrow", " tomorrow"]];
  const NOT_NAMES = new Set("The A An My Our Your His Her Their This That Today Tomorrow Tonight Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Office Bank Team Doctor Dr Mr Mrs Ms Back Up About".split(" "));
  const PERSON_RE = /\b(?:call|ring|phone|meet(?:ing)?(?:\s+with)?|reply\s+to|email|text|message|visit|follow[\s-]?up\s+with|ask|remind|pay|send(?:\s+money)?\s+to|see)\s+((?:Dr\.?\s+)?[A-Z\u0980-\u09ff][\p{L}'’.-]{1,24}(?:\s+[A-Z][\p{L}'’.-]{1,24})?)/giu; // verbs any case; names checked for a capital below
  let sugIdx = null;
  // Built once per data change: titles, people and their counts + last-used time.
  function sugIndex() {
    if (sugIdx && sugIdx.rev === dataRev) return sugIdx;
    const titles = new Map(), people = new Map();
    const bump = (map, key, label, ts) => { const o = map.get(key); if (o) { o.n++; if (ts >= o.last) { o.last = ts; o.label = label; } } else map.set(key, { key, label, n: 1, last: ts }); };
    const scan = (t) => {
      const title = String(t.title || "").replace(/\s+/g, " ").trim(); if (title.length < 2) return;
      const ts = t.mod || t.doneAt || t.created || 0;
      bump(titles, title.toLowerCase(), title, ts);
      let m; PERSON_RE.lastIndex = 0;
      while ((m = PERSON_RE.exec(title))) {
        const parts = m[1].replace(/[.,;:]+$/, "").split(/\s+/), keep = [];
        for (let i = 0; i < parts.length; i++) { const w = parts[i]; if (!/^[A-Z\u0980-\u09ff]/.test(w) || (i > 0 && NOT_NAMES.has(w))) break; keep.push(w); }
        const name = keep.join(" ");
        const first = name.replace(/^Dr\.?\s+/, "").split(" ")[0];
        if (!first || NOT_NAMES.has(first) || first.length < 2) continue;
        bump(people, name.toLowerCase(), name, ts);
      }
    };
    state.tasks.forEach(scan);
    state.archive.forEach((e) => { if (e.kind === "task") scan(e.item); });
    sugIdx = { rev: dataRev, titles: Array.from(titles.values()), people: Array.from(people.values()) };
    return sugIdx;
  }
  function rankSug(a, b, now) {
    const ra = Math.max(0, 30 - (now - a.last) / DAY), rb = Math.max(0, 30 - (now - b.last) / DAY);
    return b.n * 3 + rb / 10 - (a.n * 3 + ra / 10) || b.last - a.last || a.label.localeCompare(b.label);
  }
  const PEOPLE_VERBS = /(?:^|\s)(call|ring|phone|meet|with|to|email|text|message|visit|ask|remind|pay|see)\s+$/i;
  // Suggestions for the text typed so far (deterministic for a given state + clock). Returns [{label, value, kind, icon}].
  function suggestFor(text, max) {
    max = max || 5;
    const v = String(text || ""), now = nowMs(), out = [], seenVals = new Set();
    const push = (s) => { const k = s.value.toLowerCase().trim(); if (seenVals.has(k) || k === v.toLowerCase().trim() || out.length >= max) return; seenVals.add(k); out.push(s); };
    const m = /(\S*)$/.exec(v), tok = m ? m[1] : "", head = v.slice(0, v.length - tok.length);
    if (/^#/.test(tok)) {
      const q = tok.slice(1).toLowerCase();
      CATS.filter((c) => c.toLowerCase().indexOf(q) === 0).forEach((c) => push({ kind: "tag", label: "#" + c.toLowerCase(), value: head + "#" + c.toLowerCase() + " ", icon: "🏷" }));
      return out;
    }
    if (/^\+/.test(tok)) {
      const q = projNorm(tok.slice(1));
      state.projects.filter((p) => p.status !== "done" && projNorm(p.name).indexOf(q) === 0).sort((a, b) => P_ORDER[a.status] - P_ORDER[b.status] || a.name.localeCompare(b.name))
        .forEach((p) => push({ kind: "project", label: "+" + p.name, value: head + "+" + p.name.replace(/[^\p{L}\p{N}-]+/gu, "") + " ", icon: "📁" }));
      return out;
    }
    const ix = sugIndex(), q = v.trim().toLowerCase();
    if (q.length < 2) return out;
    // People after a verb ("call ra" → "call Rahim"), or a name being typed on its own.
    if (tok.length >= 1 && PEOPLE_VERBS.test(head)) {
      const tq = tok.toLowerCase();
      ix.people.filter((p) => p.key.indexOf(tq) === 0 || p.key.replace(/^dr\.?\s+/, "").indexOf(tq) === 0).sort((a, b) => rankSug(a, b, now)).forEach((p) => push({ kind: "person", label: head.trim() + " " + p.label, value: head + p.label + " ", icon: "👤" }));
    }
    // Titles: starts-with first, then a word inside starts with what was typed.
    const starts = [], inner = [];
    ix.titles.forEach((t) => { if (t.key === q) return; if (t.key.indexOf(q) === 0) starts.push(t); else if (q.length >= 3 && (" " + t.key).indexOf(" " + q) > -1) inner.push(t); });
    starts.sort((a, b) => rankSug(a, b, now)).concat(inner.sort((a, b) => rankSug(a, b, now))).forEach((t) => push({ kind: "title", label: t.label, value: t.label, icon: t.n > 1 ? "↻" : "🕘", n: t.n }));
    if (out.length < max && tok.length >= 2 && !PEOPLE_VERBS.test(head)) {
      const tq = tok.toLowerCase();
      ix.people.filter((p) => p.key.indexOf(tq) === 0).sort((a, b) => rankSug(a, b, now)).forEach((p) => push({ kind: "person", label: (head + p.label).trim(), value: head + p.label + " ", icon: "👤" }));
    }
    return out;
  }

  /* ---- UI: one controller per quick-add box (Today capture and the + sheet) ---- */
  const presets = {}; // input id -> verb key chosen from a chip
  function sugUI(inputId, boxId, onEnter) {
    const inp = $(inputId), box = $(boxId), st = { items: [], active: -1 };
    inp.setAttribute("role", "combobox"); inp.setAttribute("aria-autocomplete", "list"); inp.setAttribute("aria-expanded", "false"); inp.setAttribute("aria-controls", boxId + "L");
    function paint() {
      const v = inp.value, focused = document.activeElement === inp;
      st.items = v.trim() ? suggestFor(v, 5) : [];
      if (st.active >= st.items.length) st.active = -1;
      const verb = presets[inputId] && VERB[presets[inputId]];
      let html = "";
      if (!v.trim() && focused) html += '<div class="x-verbs" role="group" aria-label="Start with">' + VERBS.map((x) => '<button type="button" class="x-chip x-verb" data-verb="' + x.k + '"><span aria-hidden="true">' + x.icon + "</span>" + x.label + "</button>").join("") + "</div>";
      else if (verb && verb.askTime && focused && !/\b(\d{1,2}(:\d{2})?\s*(am|pm)|\d{1,2}:\d{2}|noon|tonight)\b/i.test(v)) html += '<div class="x-verbs x-when" role="group" aria-label="When?"><span class="x-when__l">When?</span>' + WHEN_CHIPS.map((w, i) => '<button type="button" class="x-chip" data-when="' + i + '">' + w[0] + "</button>").join("") + "</div>";
      html += '<ul class="x-ac" id="' + boxId + 'L" role="listbox" aria-label="Suggestions"' + (st.items.length && focused ? "" : " hidden") + ">" + st.items.map((s, i) => '<li role="option" id="' + boxId + "-" + i + '" data-ac="' + i + '" aria-selected="' + (i === st.active) + '"><span class="x-ac__ic" aria-hidden="true">' + s.icon + "</span><span>" + esc(s.label) + "</span>" + (s.n > 1 ? '<small>×' + s.n + "</small>" : "") + "</li>").join("") + "</ul>";
      box.innerHTML = html;
      // One tab stop per chip row; arrow keys move along it.
      box.querySelectorAll(".x-verbs").forEach((g) => g.querySelectorAll("button").forEach((b, i) => { b.tabIndex = i ? -1 : 0; }));
      box.hidden = !html || (!st.items.length && !/x-verbs/.test(html));
      const open = !!(st.items.length && focused);
      inp.setAttribute("aria-expanded", String(open));
      if (open && st.active > -1) inp.setAttribute("aria-activedescendant", boxId + "-" + st.active); else inp.removeAttribute("aria-activedescendant");
    }
    function pick(i) {
      const s = st.items[i]; if (!s) return false;
      inp.value = s.value; st.active = -1;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      try { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {}
      return true;
    }
    function useVerb(k) {
      const x = VERB[k]; if (!x) return;
      presets[inputId] = k; inp.value = x.prefix;
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      try { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) {}
      vibrate(6);
    }
    // Keep focus in the box while tapping a chip or suggestion.
    box.addEventListener("pointerdown", (e) => { if (e.target.closest("button, [data-ac]")) e.preventDefault(); });
    box.addEventListener("mousedown", (e) => { if (e.target.closest("button, [data-ac]")) e.preventDefault(); });
    box.addEventListener("click", (e) => {
      const vb = e.target.closest("[data-verb]"); if (vb) { useVerb(vb.dataset.verb); return; }
      const w = e.target.closest("[data-when]"); if (w) { inp.value = inp.value.replace(/\s+$/, "") + WHEN_CHIPS[+w.dataset.when][1] + " "; inp.dispatchEvent(new Event("input", { bubbles: true })); try { inp.focus({ preventScroll: true }); } catch (er) {} return; }
      const a = e.target.closest("[data-ac]"); if (a) pick(+a.dataset.ac);
    });
    inp.addEventListener("input", () => { if (!inp.value) delete presets[inputId]; paint(); });
    inp.addEventListener("focus", paint);
    const away = () => setTimeout(() => { const a = document.activeElement; if (a !== inp && !box.contains(a)) { box.hidden = true; inp.setAttribute("aria-expanded", "false"); } }, 150);
    inp.addEventListener("blur", away); box.addEventListener("focusout", away);
    box.addEventListener("keydown", (e) => {
      const b = e.target.closest(".x-verbs button"); if (!b) return;
      const all = Array.from(b.parentNode.querySelectorAll("button")), i = all.indexOf(b);
      const j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : -2;
      if (j === -2) { if (e.key === "Escape") { e.preventDefault(); inp.focus(); } return; }
      e.preventDefault(); const n = all[Math.max(0, Math.min(all.length - 1, j))]; all.forEach((x) => { x.tabIndex = x === n ? 0 : -1; }); n.focus();
    });
    // Enter adds the task, unless a suggestion is highlighted (then Enter / Tab picks it).
    inp.addEventListener("keydown", (e) => {
      const open = st.items.length && !box.hidden;
      if (e.key === "ArrowDown" && open) { e.preventDefault(); st.active = (st.active + 1) % st.items.length; paint(); }
      else if (e.key === "ArrowUp" && open) { e.preventDefault(); st.active = st.active <= 0 ? st.items.length - 1 : st.active - 1; paint(); }
      else if ((e.key === "Enter" || e.key === "Tab") && !e.shiftKey && open && st.active > -1 && !e.isComposing) { e.preventDefault(); pick(st.active); }
      else if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); st.items = []; st.active = -1; onEnter(); }
      else if (e.key === "Escape" && open) { e.preventDefault(); e.stopPropagation(); st.items = []; box.hidden = true; inp.setAttribute("aria-expanded", "false"); }
    });
    return { paint, preset: () => presets[inputId] || "", clear: () => { delete presets[inputId]; st.items = []; st.active = -1; paint(); }, items: () => st.items.slice(), useVerb };
  }
  // Apply a chosen verb's presets to a parsed quick-add line (explicit tokens like #tag or !1 still win).
  function applyVerb(p, k) {
    const x = VERB[k] || VERB[verbOf(p.title)]; if (!x) return p;
    p.verb = x.k;
    if (VERB[k]) { if (!p.tag && x.tag) p.tag = x.tag; if (!p.pri && x.pri) p.pri = x.pri; }
    return p;
  }
  // "Pay internet 1500 tk fri": amount + currency in a "pay" title.
  const AMT_RE = /(?:(৳|tk\.?|taka|bdt|\$|usd|€|eur|£|gbp|₹|inr|rs\.?)\s?(\d[\d,]*(?:\.\d{1,2})?))|(?:(\d[\d,]*(?:\.\d{1,2})?)\s?(৳|tk|taka|bdt|usd|dollars?|eur|euros?|gbp|inr|rupees?|rs)\b)/i;
  const CUR_WORD = { "৳": "BDT", tk: "BDT", "tk.": "BDT", taka: "BDT", bdt: "BDT", $: "USD", usd: "USD", dollar: "USD", dollars: "USD", "€": "EUR", eur: "EUR", euro: "EUR", euros: "EUR", "£": "GBP", gbp: "GBP", "₹": "INR", inr: "INR", rs: "INR", "rs.": "INR", rupee: "INR", rupees: "INR" };
  function payAmount(title) {
    const m = AMT_RE.exec(String(title || "")); if (!m) return null;
    const sym = (m[1] || m[4] || "").toLowerCase(), num = +(m[2] || m[3] || "").replace(/,/g, "");
    if (!(num > 0)) return null;
    return { amount: num, cur: CUR_WORD[sym] || "BDT", text: m[0] };
  }
  // After adding a "To pay" task with an amount and a date: offer to track it as a recurring payment.
  function payOffer(t) {
    if (!t || !t.due || (t.verb !== "pay" && verbOf(t.title) !== "pay")) return null;
    const a = payAmount(t.title); if (!a) return null;
    const name = t.title.replace(a.text, " ").replace(/^\s*pay\s+(?:for\s+|the\s+)?/i, "").replace(/\s+(bill|for)\s*$/i, " $1").replace(/\s+/g, " ").trim() || "Payment";
    const rec = t.rec === "weekly" ? "custom" : "monthly";
    return { name: name.charAt(0).toUpperCase() + name.slice(1), amount: a.amount, cur: a.cur, due: t.due, rec, every: t.rec === "weekly" ? 7 : 30, cat: /rent|bhara|ভাড়া/i.test(name) ? "rent" : /electric|gas|water|wasa|desco|dpdc|internet|wifi|link3|bill/i.test(name) ? "utility" : /card/i.test(name) ? "card" : /emi|loan/i.test(name) ? "loan" : /insurance|policy/i.test(name) ? "insurance" : /school|tuition|fee/i.test(name) ? "school" : /netflix|spotify|subscription|youtube|icloud|google one|chatgpt/i.test(name) ? "subscription" : "other" };
  }
  function offerTrack(t, msg) {
    const o = payOffer(t); if (!o) return false;
    toast(msg + " · Track as a recurring payment?", "Track", () => openBillSheet(null, o), 7000);
    return true;
  }

  const capSug = sugUI("capInput", "capSug", saveCapture), qSug = sugUI("qInput", "qSug", saveQuick);

  // v8: one shared item → one Inbox task. A link found in the text becomes the task's note; the title is the
  // shared title, else the text without the link, else the link's host.
  function addShared(sh) {
    let url = sh.url, text = sh.text;
    const m = !url && text.match(/https?:\/\/\S+/); if (m) { url = m[0]; text = text.replace(m[0], "").trim(); }
    if (url && !okHttps(url.replace(/^http:/i, "https:"))) url = "";
    let title = (sh.title || text || "").replace(/\s+/g, " ").trim();
    if (!title && url) { try { title = new URL(url).hostname.replace(/^www\./, ""); } catch (e) {} }
    if (!title) return null;
    const res = addTaskFrom({ title: title.slice(0, 200) }, {});
    const t = res.task; t.inbox = true; delete t.due;
    const extra = [sh.title && text && text !== title ? text : "", url].filter(Boolean).join("\n");
    if (extra) t.notes = extra.slice(0, 2000);
    save(); renderAll();
    toast("Saved to Inbox", "Triage", openTriage, 5000);
    return t;
  }
  $("sErrCopy").onclick = () => {
    const txt = errLog().map((x) => x.at + " v" + x.v + " " + x.kind + ": " + x.msg + (x.where ? " @ " + x.where : "")).join("\n");
    const done = () => toast("Error log copied", "Clear", () => { try { localStorage.removeItem(ERR_KEY); } catch (e) {} paintErrRow(); }, 5000);
    try { navigator.clipboard.writeText(txt).then(done, () => { prompt("Error log", txt); }); } catch (e) { prompt("Error log", txt); }
  };
  paintErrRow();
  /* ================= Start ================= */
  const params = new URLSearchParams(location.search);
  const action = params.get("action");
  // v8 Web Share Target (GET /?share=1&title=&text=&url=): the shared text or link lands in the Inbox.
  const shared = params.get("share") ? { title: (params.get("title") || "").trim(), text: (params.get("text") || "").trim(), url: (params.get("url") || "").trim() } : null;
  if (shared) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} }
  if (action) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} }
  fillTagSelect($("gCat"), DEFAULT_CAT); fillTagSelect($("pCat"), DEFAULT_CAT);
  homeTab = settings.start === "last" ? (TABS.indexOf(settings.lastTab) > -1 ? settings.lastTab : "today") : TABS.indexOf(settings.start === "all" ? "tasks" : settings.start) > -1 ? (settings.start === "all" ? "tasks" : settings.start) : "today";
  purgeTrash();
  tab = "";
  applyAccent(); applyTextSize();
  if (lockCfg.on) showLock(); // before anything renders
  applyPlannedFocus();
  const tabParam = params.get("tab"); if (tabParam && TABS.indexOf(tabParam === "all" ? "tasks" : tabParam) > -1) homeTab = tabParam === "all" ? "tasks" : tabParam;
  showTab(homeTab, { initial: true, force: true });
  renderAll(); firstPaint = false; syncThemeMeta(); renderBanner();
  flushSave();
  if (BOOT_T0) window.__fikroBootMs = performance.now() - BOOT_T0; // script start → first render done
  if (loadProblem && !recovered) setTimeout(() => toast("Saved data couldn't be read; a copy was kept.", null, null, 5000), 300);
  if (action === "new-task") openAdd("task");
  else if (action === "new-note") openEditor(null);
  else if (action === "search" && !lockCfg.on) openSearch("");
  else if (action === "new-payment") openBillSheet(null);
  if (shared) addShared(shared);
  checkReminders();
  // v7: ask once for persistent storage (images live in IndexedDB) and tidy image blobs no note references.
  setTimeout(() => { askPersist(); if (window.requestIdleCallback) requestIdleCallback(() => gcImages(), { timeout: 10000 }); else gcImages(); }, 4000);

  /* ================= Service worker (offline) ================= */
  // v8: an installed app can stay in memory for days, so check for a new version when it comes back to the
  // foreground (at most every 30 min) and apply a ready update then, if nothing is open and nothing is being typed.
  const swUpdate = { reg: null, ready: false, checked: Date.now() };
  function swResume() {
    if (document.visibilityState !== "visible") return;
    const typing = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && document.activeElement.value;
    if (swUpdate.ready && !overlays.length && !typing && !lockState.locked) { flushSave(); location.reload(); return; }
    if (swUpdate.reg && Date.now() - swUpdate.checked > 30 * 60e3) { swUpdate.checked = Date.now(); swUpdate.reg.update().catch(() => {}); }
  }
  document.addEventListener("visibilitychange", swResume);
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js", { scope: "./" }).then((reg) => {
        reg.addEventListener("updatefound", () => {
          const w = reg.installing; if (!w) return;
          w.addEventListener("statechange", () => {
            if (w.state === "installed" && navigator.serviceWorker.controller) { swUpdate.ready = true; toast("A new version of BirdsVee is ready", "Reload", () => location.reload(), 10000); }
          });
        });
        swUpdate.reg = reg;
      }).catch(() => {});
    });
  }

  /* Small, read-only hooks for automated tests and debugging. */

  /* ================= v9 Bangla interface =================
     English stays the source. When the language is Bangla, a translation layer rewrites interface text as it is
     rendered (exact phrases, then " · "-separated parts with patterns for counts, times and dates). Your own words
     (task titles, notes, names) are never touched. Dates use the bn-BD locale. Switching back restores English. */
  const BN10 = {"Style": "স্টাইল", "Hark": "হার্ক", "Scenic": "দৃশ্যপট", "Calm sky gradient, no photos.": "শান্ত আকাশি রং, কোনো ছবি নেই।", "Photo backgrounds and accent colours.": "ছবির ব্যাকগ্রাউন্ড আর রঙের পছন্দ।", "Voice input": "ভয়েস ইনপুট", "Listening…": "শুনছি…", "Microphone blocked": "মাইক্রোফোন বন্ধ আছে", "Didn't catch that": "বুঝতে পারিনি", "Add to today…": "আজ যোগ করুন…", "Top 3 focus": "সেরা ৩ ফোকাস", "Shut down the day": "দিন শেষ করুন", "Pinned": "পিন করা", "Swipe right to complete, 👈 left to delete. Hold or drag ⋮⋮ to reorder. Tap a task to edit.": "ডানে টানলে শেষ, 👈 বামে টানলে মুছে যাবে। ⋮⋮ ধরে টেনে সাজান। এডিট করতে কাজে ট্যাপ করুন।", "Archive": "আর্কাইভ", "Trash": "ট্র্যাশ", "Renewals & payments": "রিনিউ ও পেমেন্ট", "Task reminders": "কাজের রিমাইন্ডার", "Prayer times · Dhaka": "নামাজের সময় · ঢাকা", "Rent": "ভাড়া", "Utility bill": "ইউটিলিটি বিল", "Subscription": "সাবস্ক্রিপশন", "Card bill": "কার্ডের বিল", "Insurance": "বীমা", "Loan / EMI": "ঋণ / কিস্তি", "School fee": "স্কুলের বেতন", "Other": "অন্যান্য", "Add to Google Calendar": "গুগল ক্যালেন্ডারে যোগ", "Pin to the top of its list": "লিস্টের উপরে পিন", "In Top 3 focus": "সেরা ৩ ফোকাসে"};
  const BN11 = {"Lists": "লিস্ট", "New list": "নতুন লিস্ট", "Add item": "আইটেম যোগ করুন", "List": "লিস্ট"};
  const BN = {"Today": "আজ", "Upcoming": "আসন্ন", "All": "সব", "Plan": "পরিকল্পনা", "Tasks": "কাজ", "Notes": "নোট", "Reminders": "রিমাইন্ডার", "All tasks": "সব কাজ", "Search": "খুঁজুন", "Search (/)": "খুঁজুন (/)", "Settings": "সেটিংস", "Search everything": "সবকিছু খুঁজুন", "Search everything (/ or Ctrl K)": "সবকিছু খুঁজুন (/ বা Ctrl K)", "Search tasks, notes, goals…": "কাজ, নোট, লক্ষ্য খুঁজুন…", "Quick add to today": "আজকের জন্য দ্রুত যোগ", "Add to today… e.g. Call Abba 5pm #family": "আজ যোগ করুন… যেমন: আব্বাকে ফোন বিকাল ৫টা #family", "Add task": "কাজ যোগ", "Add": "যোগ", "New task or note": "নতুন কাজ বা নোট", "Sections": "বিভাগ", "Tasks views": "কাজের ভিউ", "⭐ Top 3 focus": "⭐ সেরা ৩ ফোকাস", "Overdue": "সময় পার হয়ে গেছে", "This week": "এই সপ্তাহ", "Pinned links": "পিন করা লিংক", "🌙 Shut down the day": "🌙 দিন শেষ করুন", "Shut down the day": "দিন শেষ করুন", "Review, roll over, pick tomorrow's top 3": "পর্যালোচনা, বাকি কাজ সরান, কালকের সেরা ৩ বাছুন", "Add to Top 3 focus": "সেরা ৩-এ যোগ করুন", "Remove from Top 3 focus": "সেরা ৩ থেকে সরান", "Edit task:": "কাজ এডিট:", "Edit task": "কাজ এডিট", "✓ Done": "✓ শেষ", "Delete": "মুছুন", "Done": "শেষ", "Drag to reorder": "সাজাতে টানুন", "Has notes": "নোট আছে", "Steps done": "ধাপ শেষ", "Pinned": "পিন করা", "📌 Pinned": "📌 পিন করা", "Others": "অন্যান্য", "Fajr": "ফজর", "Sunrise": "সূর্যোদয়", "Dhuhr": "জোহর", "Asr": "আসর", "Maghrib": "মাগরিব", "Isha": "এশা", "Work": "কাজ", "Personal": "ব্যক্তিগত", "Family": "পরিবার", "Health": "স্বাস্থ্য", "Finance": "অর্থ", "Learning": "শেখা", "Deen": "দ্বীন", "Misc": "অন্যান্য", "General": "সাধারণ", "P1 Urgent": "P1 জরুরি", "P2 High": "P2 উচ্চ", "P3 Normal": "P3 সাধারণ", "P4 Low": "P4 কম", "High priority": "উচ্চ অগ্রাধিকার", "Low priority": "কম অগ্রাধিকার", "Priority": "অগ্রাধিকার", "Tomorrow": "আগামীকাল", "Next week": "আগামী সপ্তাহ", "Someday": "কোনো একদিন", "No date": "তারিখ নেই", "Due this week": "এই সপ্তাহে", "Monday": "সোমবার", "Tuesday": "মঙ্গলবার", "Wednesday": "বুধবার", "Thursday": "বৃহস্পতিবার", "Friday": "শুক্রবার", "Saturday": "শনিবার", "Sunday": "রবিবার", "By date": "তারিখ অনুযায়ী", "By priority": "অগ্রাধিকার অনুযায়ী", "Matrix": "ম্যাট্রিক্স", "Task view": "কাজের ভিউ", "Filter tasks (try “bills”, “overdue”, “#work”)": "কাজ ফিল্টার করুন (যেমন “bills”, “overdue”, “#work”)", "Filter tasks": "কাজ ফিল্টার করুন", "Filter by priority": "অগ্রাধিকার দিয়ে ফিল্টার করুন", "Filter by category": "বিভাগ দিয়ে ফিল্টার করুন", "👉 Swipe right to complete, 👈 left to delete. Hold or drag ⋮⋮ to reorder. Tap a task to edit.": "👉 ডানে টানলে শেষ, 👈 বামে টানলে মুছে যাবে। ⋮⋮ ধরে টেনে সাজান। এডিট করতে কাজে ট্যাপ করুন।", "Got it": "বুঝেছি", "Completed": "সম্পন্ন", "Archive completed": "সম্পন্নগুলো আর্কাইভ", "Planner": "প্ল্যানার", "Goals": "লক্ষ্য", "Projects": "প্রজেক্ট", "Plan section": "পরিকল্পনা বিভাগ", "Planner view": "প্ল্যানার ভিউ", "Day": "দিন", "Week": "সপ্তাহ", "Month": "মাস", "Year": "বছর", "Quarter": "ত্রৈমাসিক", "Top 3 priorities": "সেরা ৩ অগ্রাধিকার", "Schedule": "শিডিউল", "End-of-day reflection": "দিনশেষের ভাবনা", "Daily intention": "আজকের নিয়ত", "Today I will…": "আজ আমি…", "What went well today?": "আজ কী ভালো হলো?", "What to improve?": "কী ভালো করা যায়?", "What did I learn?": "কী শিখলাম?", "What went well?": "কী ভালো হলো?", "What got in the way?": "কী বাধা দিল?", "Gratitude": "কৃতজ্ঞতা", "Mood": "মেজাজ", "Wins": "অর্জন", "Lessons": "শিক্ষা", "Next week's focus": "আগামী সপ্তাহের ফোকাস", "Next week is about…": "আগামী সপ্তাহের লক্ষ্য…", "Monthly goals": "মাসিক লক্ষ্য", "Yearly goals": "বার্ষিক লক্ষ্য", "Month by month": "মাস অনুযায়ী", "+ Add": "+ যোগ", "+ Goal": "+ লক্ষ্য", "+ Project": "+ প্রজেক্ট", "New goal": "নতুন লক্ষ্য", "New project": "নতুন প্রজেক্ট", "Active": "চলমান", "Achieved": "অর্জিত", "Paused": "স্থগিত", "Planning": "পরিকল্পনায়", "On hold": "স্থগিত", "Milestones": "মাইলস্টোন", "Linked tasks": "সংযুক্ত কাজ", "New note": "নতুন নোট", "Quick note": "দ্রুত নোট", "Filter notes": "নোট ফিল্টার করুন", "Filter notes (try “meeting”, “#label”, “photo”)": "নোট ফিল্টার করুন (যেমন “meeting”, “#label”, “photo”)", "Jot a quick note… (first line becomes the title)": "দ্রুত লিখুন… (প্রথম লাইন শিরোনাম হবে)", "Write something…  (start a line with - [ ] for a checklist; paste or add images)": "কিছু লিখুন… (চেকলিস্টের জন্য লাইনের শুরুতে - [ ] দিন; ছবি যোগ বা পেস্ট করুন)", "Title": "শিরোনাম", "Note title": "নোটের শিরোনাম", "Note body": "নোটের লেখা", "Note colour": "নোটের রং", "Pin note": "নোট পিন করুন", "Archive note": "নোট আর্কাইভ", "Delete note": "নোট মুছুন", "Share note": "নোট শেয়ার", "Save note": "নোট সংরক্ষণ", "Edit note": "নোট এডিট", "Add image": "ছবি যোগ", "Image": "ছবি", "Images": "ছবি", "Close image": "ছবি বন্ধ", "Next image": "পরের ছবি", "Previous image": "আগের ছবি", "Remove image from note": "নোট থেকে ছবি সরান", "Checklist": "চেকলিস্ট", "Blank": "ফাঁকা", "Empty page": "খালি পাতা", "Meeting": "মিটিং", "Daily reflection": "দৈনিক ভাবনা", "Tick items off": "টিক দিয়ে শেষ করুন", "Agenda, notes, actions": "আলোচ্য, নোট, করণীয়", "Gratitude, wins, tomorrow": "কৃতজ্ঞতা, অর্জন, আগামীকাল", "Or start from a template": "অথবা টেমপ্লেট থেকে শুরু", "🗄 Archive": "🗄 আর্কাইভ", "🗑 Trash": "🗑 ট্র্যাশ", "Archive": "আর্কাইভ", "Empty Trash": "ট্র্যাশ খালি করুন", "💳 Renewals & payments": "💳 রিনিউ ও পেমেন্ট", "⏰ Task reminders": "⏰ কাজের রিমাইন্ডার", "🕌 Prayer times · Dhaka": "🕌 নামাজের সময় · ঢাকা", "Mark paid": "পরিশোধ", "New payment": "নতুন পেমেন্ট", "Paid": "পরিশোধ", "Due soon": "শিগগির দিতে হবে", "Recent payments": "সাম্প্রতিক পেমেন্ট", "None paid yet": "এখনো কিছু দেওয়া হয়নি", "Tap to see payments": "পেমেন্ট দেখতে ট্যাপ করুন", "Payments summary": "পেমেন্টের সারাংশ", "Name": "নাম", "Amount": "পরিমাণ", "Currency": "মুদ্রা", "Next due": "পরের তারিখ", "Repeat": "পুনরাবৃত্তি", "Remind days before": "কত দিন আগে মনে করাবে", "Renews automatically": "অটো রিনিউ", "Payment method / notes": "পেমেন্টের মাধ্যম / নোট", "Category": "বিভাগ", "One-time": "একবার", "Daily": "প্রতিদিন", "Weekly": "সাপ্তাহিক", "Monthly": "মাসিক", "Quarterly": "ত্রৈমাসিক", "Yearly": "বার্ষিক", "Every 6 months": "প্রতি ৬ মাসে", "Every N days": "প্রতি N দিনে", "🏠 Rent": "🏠 ভাড়া", "💡 Utility bill": "💡 ইউটিলিটি বিল", "📺 Subscription": "📺 সাবস্ক্রিপশন", "💳 Card bill": "💳 কার্ডের বিল", "🛡️ Insurance": "🛡️ বীমা", "🏦 Loan / EMI": "🏦 ঋণ / কিস্তি", "🎓 School fee": "🎓 স্কুলের বেতন", "🧾 Other": "🧾 অন্যান্য", "Alerts fire while BirdsVee is open. Add a task or payment to your calendar for reminders when it's closed.": "BirdsVee খোলা থাকলে অ্যালার্ট আসে। বন্ধ থাকলেও মনে করাতে কাজ বা পেমেন্ট ক্যালেন্ডারে যোগ করুন।", "No timed tasks in the next 2 weeks": "আগামী ২ সপ্তাহে সময় দেওয়া কোনো কাজ নেই", "Give a task a time (e.g. “Call Abba 5pm”) and it shows up here with its reminder.": "কাজে সময় দিন (যেমন “আব্বাকে ফোন বিকাল ৫টা”), রিমাইন্ডারসহ এখানে দেখাবে।", "Calculated on the device (Islamic Foundation 18°, Hanafi Asr). Approximate; follow your local mosque.": "ডিভাইসেই হিসাব (ইসলামিক ফাউন্ডেশন ১৮°, হানাফি আসর)। আনুমানিক; স্থানীয় মসজিদের সময় মেনে চলুন।", "Calculated on the device (Islamic Foundation 18°, Shafiʿi Asr). Approximate; follow your local mosque.": "ডিভাইসেই হিসাব (ইসলামিক ফাউন্ডেশন ১৮°, শাফেয়ি আসর)। আনুমানিক; স্থানীয় মসজিদের সময় মেনে চলুন।", "Calculated on the device (Islamic Foundation Bangladesh method, 18°). Approximate, within a few minutes; follow your local mosque.": "ডিভাইসেই হিসাব (ইসলামিক ফাউন্ডেশন বাংলাদেশ পদ্ধতি, ১৮°)। কয়েক মিনিট এদিক-ওদিক হতে পারে; স্থানীয় মসজিদের সময় মেনে চলুন।", "Appearance": "চেহারা", "Theme": "থিম", "System": "সিস্টেম", "Light": "হালকা", "Dark": "গাঢ়", "Background": "ব্যাকগ্রাউন্ড", "Auto by time": "সময় অনুযায়ী", "Fixed scene": "নির্দিষ্ট দৃশ্য", "Off": "বন্ধ", "Pick a fixed scene": "একটি দৃশ্য বাছুন", "Background dim & blur": "ব্যাকগ্রাউন্ড ঝাপসা", "Show background on every screen": "সব স্ক্রিনে ব্যাকগ্রাউন্ড", "Accent colour": "মূল রং", "Text size": "লেখার আকার", "Small": "ছোট", "Default": "স্বাভাবিক", "Large": "বড়", "Greeting name": "সম্ভাষণের নাম", "Leave empty for no name": "নাম না চাইলে খালি রাখুন", "Greet with “Assalamu alaikum” at dawn": "ভোরে “আসসালামু আলাইকুম” বলে সম্ভাষণ", "Today layout": "আজকের বিন্যাস", "Compact": "সংক্ষিপ্ত", "Detailed": "বিস্তারিত", "Detailed adds the quote, progress ring and weekly stats.": "বিস্তারিত বিন্যাসে উক্তি, অগ্রগতি ও সাপ্তাহিক হিসাব দেখায়।", "Dawn": "ভোর", "Morning": "সকাল", "Afternoon": "দুপুর", "Evening": "সন্ধ্যা", "Night": "রাত", "App Lock": "অ্যাপ লক", "Turn on App Lock": "অ্যাপ লক চালু", "Lock now": "এখনই লক", "BirdsVee is locked": "BirdsVee লক করা", "Unlock": "আনলক", "Forgot PIN?": "পিন ভুলে গেছেন?", "PIN": "পিন", "New PIN (4–6 digits)": "নতুন পিন (৪–৬ সংখ্যা)", "Repeat PIN": "পিন আবার দিন", "Use fingerprint or face": "ফিঙ্গারপ্রিন্ট বা মুখ ব্যবহার", "Unlock with fingerprint / face": "ফিঙ্গারপ্রিন্ট / মুখ দিয়ে আনলক", "Lock again after leaving the app": "অ্যাপ থেকে বের হলে আবার লক", "Immediately": "সাথে সাথে", "After 1 minute": "১ মিনিট পরে", "After 5 minutes": "৫ মিনিট পরে", "After 15 minutes": "১৫ মিনিট পরে", "Install": "ইনস্টল", "Install BirdsVee": "BirdsVee ইনস্টল করুন", "Full screen, offline, one tap from your home screen.": "পুরো স্ক্রিন, অফলাইন, হোম স্ক্রিন থেকে এক ট্যাপে।", "Not now": "এখন না", "Add to Home Screen": "হোম স্ক্রিনে যোগ", "Start screen": "শুরুর স্ক্রিন", "Week starts on": "সপ্তাহ শুরু", "Notifications": "নোটিফিকেশন", "Allow notifications": "নোটিফিকেশন চালু", "Show prayer times on Today (Dhaka)": "আজ-এ নামাজের সময় দেখান (ঢাকা)", "Asr calculation": "আসরের হিসাব", "Asr time": "আসরের সময়", "Hanafi": "হানাফি", "Shafi'i": "শাফেয়ি", "Hijri date adjustment": "হিজরি তারিখ সমন্বয়", "−1 day (Bangladesh)": "−১ দিন (বাংলাদেশ)", "0 (Umm al-Qura)": "০ (উম্মুল কুরা)", "−2 days": "−২ দিন", "Backup": "ব্যাকআপ", "Export .json": "এক্সপোর্ট .json", "Import file": "ফাইল ইমপোর্ট", "Copy backup": "ব্যাকআপ কপি", "Storage": "সংরক্ষণ", "Keep data persistent": "ডেটা স্থায়ী রাখুন", "Recovery copies": "পুনরুদ্ধার কপি", "Erase and reset": "মুছে রিসেট", "Saved on this device. Export a backup anytime.": "এই ডিভাইসে সংরক্ষিত। যেকোনো সময় ব্যাকআপ নিন।", "Keyboard shortcuts": "কিবোর্ড শর্টকাট", "Insights": "পরামর্শ", "Pinned filters": "পিন করা ফিল্টার", "Language": "ভাষা", "Close": "বন্ধ", "Cancel": "বাতিল", "Save": "সংরক্ষণ", "Save and close": "সংরক্ষণ করে বন্ধ", "Back": "ফিরে যান", "Next": "পরবর্তী", "Skip": "বাদ দিন", "Later": "পরে", "Open": "খুলুন", "Edit…": "এডিট…", "Share": "শেয়ার", "Copy": "কপি", "Task": "কাজ", "Note": "নোট", "New task": "নতুন কাজ", "Add a task or a note": "কাজ বা নোট যোগ করুন", "Call Abba tomorrow 5pm #family !": "আব্বাকে ফোন কাল বিকাল ৫টা #family !", "More options": "আরও অপশন", "Date": "তারিখ", "Time": "সময়", "Time (reminder)": "সময় (রিমাইন্ডার)", "Due date": "শেষ তারিখ", "Steps": "ধাপ", "Add a step": "ধাপ যোগ", "Add a step…": "ধাপ যোগ…", "Details, links, numbers…": "বিস্তারিত, লিংক, নম্বর…", "Project": "প্রজেক্ট", "Goal": "লক্ষ্য", "Goal (optional)": "লক্ষ্য (ঐচ্ছিক)", "Remind me": "মনে করাবে", "At the time": "ঠিক সময়ে", "5 min before": "৫ মিনিট আগে", "15 min before": "১৫ মিনিট আগে", "30 min before": "৩০ মিনিট আগে", "1 hour before": "১ ঘণ্টা আগে", "Repeats": "পুনরাবৃত্তি", "Never": "কখনো না", "📅 Add to Google Calendar": "📅 গুগল ক্যালেন্ডারে যোগ", "Download .ics": ".ics ডাউনলোড", "📌 Pin to the top of its list": "📌 লিস্টের উপরে পিন", "⭐ In Top 3 focus": "⭐ সেরা ৩ ফোকাসে", "Inbox triage": "ইনবক্স গোছানো", "Triage inbox": "ইনবক্স গোছান", "Done for now": "আপাতত শেষ", "Weekly review": "সাপ্তাহিক পর্যালোচনা", "Close the day": "দিন শেষ", "Roll over to tomorrow": "কালকে সরান", "Tomorrow's top 3": "কালকের সেরা ৩", "Set a focus for the week": "সপ্তাহের ফোকাস ঠিক করুন", "This week’s focus": "এই সপ্তাহের ফোকাস", "This week's focus and goals": "এই সপ্তাহের ফোকাস ও লক্ষ্য", "Move all to today": "সব আজকে আনুন", "Hide this insight for today": "আজকের জন্য লুকান", "Plan the week": "সপ্তাহ পরিকল্পনা", "Start review": "পর্যালোচনা শুরু", "Open payments": "পেমেন্ট খুলুন", "Open goal": "লক্ষ্য খুলুন", "Open project": "প্রজেক্ট খুলুন", "day streak": "দিন টানা", "done today": "আজ শেষ", "Today's progress": "আজকের অগ্রগতি", "Motivation. Tap for another.": "অনুপ্রেরণা। আরেকটির জন্য ট্যাপ করুন।", "No matches": "কিছু মেলেনি", "Close search": "খোঁজা বন্ধ", "Clear search": "খোঁজা মুছুন", "Move through search results": "ফলাফলে যান", "Dismiss notice": "বার্তা বন্ধ", "Close sheet": "বন্ধ", "Status": "অবস্থা", "Progress": "অগ্রগতি", "Target": "লক্ষ্যমাত্রা", "Target date": "লক্ষ্য তারিখ", "Deadline": "শেষ সময়", "Why it matters": "কেন জরুরি", "Horizon": "সময়সীমা", "Unit": "একক", "Track progress by": "অগ্রগতি মাপুন", "Assalamu alaikum": "আসসালামু আলাইকুম", "Good morning": "শুভ সকাল", "Good afternoon": "শুভ অপরাহ্ন", "Good evening": "শুভ সন্ধ্যা", "Good night": "শুভ রাত্রি", "Rise and shine": "জেগে উঠুন", "Early start": "ভোরের শুরু", "A fresh start": "নতুন শুরু", "Bismillah. A new day begins": "বিসমিল্লাহ। নতুন দিন শুরু", "Fajr calm, clear mind": "ফজরের প্রশান্তি, পরিষ্কার মন", "The day is yours": "দিনটা আপনার", "Quiet hours, clear mind": "নীরব সময়, পরিষ্কার মন", "Let's make today count": "আজকের দিনটা কাজে লাগাই", "One clear step at a time": "এক এক করে স্পষ্ট পদক্ষেপ", "Top 3 first, the rest will follow": "আগে সেরা ৩, বাকিটা পরে", "Keep the momentum": "গতি ধরে রাখুন", "Halfway there, keep going": "অর্ধেক পথ, চালিয়ে যান", "Steady wins the day": "ধীরে স্থির, জয় নিশ্চিত", "Time to wind down": "এবার একটু থামুন", "Wrap up and reflect": "গুছিয়ে নিন, ভাবুন", "Finish light, rest well": "হালকা শেষ, ভালো বিশ্রাম", "Rest well": "ভালো বিশ্রাম নিন", "Tomorrow is a fresh page": "কাল নতুন পাতা", "Rest is productive too": "বিশ্রামও কাজের অংশ", "Preview mode: this browser blocks storage, so changes last only until you close the page. Export a backup in Settings to keep them.": "প্রিভিউ মোড: এই ব্রাউজার সংরক্ষণ আটকায়, তাই পাতা বন্ধ করলে পরিবর্তন থাকবে না। রাখতে সেটিংসে ব্যাকআপ নিন।", "Undo": "ফেরান", "Restored": "ফেরানো হয়েছে", "Added": "যোগ হয়েছে", "Saved": "সংরক্ষিত", "Deleted": "মুছে ফেলা হয়েছে", "Trash": "ট্র্যাশ", "next": "পরের", "Monthly, all recurring": "মাসিক, সব নিয়মিত", "This month": "এই মাস", "This year": "এই বছর", "All on time ✓": "সব সময়মতো ✓", "Not yet": "এখনো না", "So far": "এ পর্যন্ত", "at the time": "ঠিক সময়ে", "Auto": "অটো", "Auto (Misc)": "অটো (অন্যান্য)", "Filter": "ফিল্টার করুন", "Filter items": "আইটেম ফিল্টার করুন", "Next day": "পরের দিন", "Previous day": "আগের দিন", "Add a milestone": "মাইলস্টোন যোগ", "Add a milestone…": "মাইলস্টোন যোগ…", "Add a task to this project": "এই প্রজেক্টে কাজ যোগ", "Add a task to this project…": "এই প্রজেক্টে কাজ যোগ…", "Add link": "লিংক যোগ", "Link name": "লিংকের নাম", "Link address": "লিংকের ঠিকানা", "Link (optional)": "লিংক (ঐচ্ছিক)", "Label (optional)": "লেবেল (ঐচ্ছিক)", "Note label (optional)": "নোটের লেবেল (ঐচ্ছিক)", "Project name": "প্রজেক্টের নাম", "Pick a task…": "একটি কাজ বাছুন…", "Pick a task for priority 1": "অগ্রাধিকার ১-এর কাজ বাছুন", "Pick a task for priority 2": "অগ্রাধিকার ২-এর কাজ বাছুন", "Pick a task for priority 3": "অগ্রাধিকার ৩-এর কাজ বাছুন", "Priority 1": "অগ্রাধিকার ১", "Priority 2": "অগ্রাধিকার ২", "Priority 3": "অগ্রাধিকার ৩", "Mark priority 1 done": "অগ্রাধিকার ১ শেষ", "Mark priority 2 done": "অগ্রাধিকার ২ শেষ", "Mark priority 3 done": "অগ্রাধিকার ৩ শেষ", "Increase progress": "অগ্রগতি বাড়ান", "Decrease progress": "অগ্রগতি কমান", "Toggle checklist item": "চেকলিস্টে টিক দিন", "Every how many days?": "কত দিন পরপর?", "When?": "কখন?", "A number": "একটি সংখ্যা", "Alhamdulillah for…": "আলহামদুলিল্লাহ, যার জন্য…", "Wins, progress, good habits…": "অর্জন, অগ্রগতি, ভালো অভ্যাস…", "Your motivation, in a line or two": "আপনার অনুপ্রেরণা, এক-দুই লাইনে", "Look back": "ফিরে দেখা", "Loose ends": "বাকি কাজ", "Alerts work while BirdsVee is open. For reminders when it's closed, use Add to Calendar.": "BirdsVee খোলা থাকলে অ্যালার্ট কাজ করে। বন্ধ থাকলেও মনে করাতে ক্যালেন্ডারে যোগ করুন।", "BirdsVee alerts you while it's open. A calendar event reminds you even when BirdsVee is closed.": "BirdsVee খোলা থাকলে সতর্ক করে। ক্যালেন্ডার ইভেন্ট বন্ধ থাকলেও মনে করায়।", "BirdsVee reminds you while it's open. A calendar event (repeating, with an alert on the reminder day) works when it's closed.": "BirdsVee খোলা থাকলে মনে করায়। বন্ধ থাকলে ক্যালেন্ডার ইভেন্ট (নিয়মিত, রিমাইন্ডারের দিনে অ্যালার্ট) কাজ করে।", "Set a time to get a reminder and add it to your calendar.": "রিমাইন্ডার পেতে সময় দিন এবং ক্যালেন্ডারে যোগ করুন।", "No timed tasks. Give a task a time and it’s blocked in here.": "সময় দেওয়া কোনো কাজ নেই। কাজে সময় দিলে এখানে বসে যাবে।", "Ticking the last step completes the task": "শেষ ধাপে টিক দিলে কাজ শেষ হয়", "Lock BirdsVee on this device": "এই ডিভাইসে BirdsVee লক করুন", "Locks the app on this device. Your data stays on the device; Cloudflare Access protects the web address.": "এই ডিভাইসে অ্যাপ লক করে। ডেটা ডিভাইসেই থাকে; ওয়েব ঠিকানা Cloudflare Access দিয়ে সুরক্ষিত।", "Fingerprint / face isn't available in this browser, so BirdsVee uses your PIN.": "এই ব্রাউজারে ফিঙ্গারপ্রিন্ট / মুখ নেই, তাই BirdsVee পিন ব্যবহার করে।", "This browser can't store a PIN securely, so App Lock is unavailable here.": "এই ব্রাউজার নিরাপদে পিন রাখতে পারে না, তাই এখানে অ্যাপ লক নেই।", "Reset BirdsVee on this device.": "এই ডিভাইসে BirdsVee রিসেট করুন।", "This erases all tasks, notes, goals and plans stored here, and removes the lock. You can import a backup you exported earlier.": "এতে এখানকার সব কাজ, নোট, লক্ষ্য ও পরিকল্পনা মুছে যাবে এবং লক সরে যাবে। আগের ব্যাকআপ ইমপোর্ট করতে পারবেন।", "Type ERASE to confirm": "নিশ্চিত করতে ERASE লিখুন", "Start fresh": "নতুন করে শুরু", "Replace everything": "সব বদলে দিন", "Merge (keep newer copies)": "মিলিয়ে নিন (নতুনগুলো রাখুন)", "When importing": "ইমপোর্টের সময়", "Import pasted JSON": "পেস্ট করা JSON ইমপোর্ট", "Paste exported JSON here": "এক্সপোর্ট করা JSON এখানে পেস্ট করুন", "Copy or paste a backup as text": "ব্যাকআপ লেখা হিসেবে কপি বা পেস্ট", "Backup JSON": "ব্যাকআপ JSON", "Copies BirdsVee kept aside (before upgrades, or if saved data was ever damaged).": "BirdsVee যে কপিগুলো আলাদা রেখেছে (আপডেটের আগে, বা ডেটা নষ্ট হলে)।", "Last used": "শেষ ব্যবহার", "Add BirdsVee to your Home Screen": "হোম স্ক্রিনে BirdsVee যোগ করুন", "Shortcuts:": "শর্টকাট:", "This help": "এই সাহায্য", "Tip: type": "টিপ: লিখুন", "Tasks & Deen": "কাজ ও দ্বীন", "e.g. Office move": "যেমন: অফিস বদল", "e.g. Read 12 books": "যেমন: ১২টি বই পড়া", "e.g. Internet, House rent, Netflix": "যেমন: ইন্টারনেট, বাসা ভাড়া, Netflix", "bKash, card ending 1234, account no., reference…": "বিকাশ, কার্ডের শেষ ১২৩৪, অ্যাকাউন্ট নং, রেফারেন্স…", "Green accent": "সবুজ", "Blue accent": "নীল", "Purple accent": "বেগুনি", "Rose accent": "গোলাপি", "Orange accent": "কমলা", "Teal accent": "ফিরোজা", "yellow": "হলুদ", "blue": "নীল", "pink": "গোলাপি", "mint": "পুদিনা", "lilac": "বেগুনি", "peach": "পীচ", "Scroll and tap": "স্ক্রল করে ট্যাপ", "Calendar": "ক্যালেন্ডার", "Changes with the time of day. Now: Night.": "দিনের সময়ের সাথে বদলায়। এখন: রাত।", "Changes with the time of day. Now: Dawn.": "দিনের সময়ের সাথে বদলায়। এখন: ভোর।", "Changes with the time of day. Now: Morning.": "দিনের সময়ের সাথে বদলায়। এখন: সকাল।", "Changes with the time of day. Now: Afternoon.": "দিনের সময়ের সাথে বদলায়। এখন: দুপুর।", "Changes with the time of day. Now: Evening.": "দিনের সময়ের সাথে বদলায়। এখন: সন্ধ্যা।"};
  Object.assign(BN, BN10); // v10 phrases
  Object.assign(BN, BN11); // v11 phrases
  Object.assign(BN, {"Morning brief": "সকালের ব্রিফ", "Open brief now": "এখনই ব্রিফ খুলুন", "📅 Daily reminder in Google Calendar": "📅 গুগল ক্যালেন্ডারে প্রতিদিনের রিমাইন্ডার", "Shows once a day, the first time you open BirdsVee after this time (Dhaka). The calendar reminder works even when BirdsVee is closed.": "প্রতিদিন এই সময়ের পরে প্রথমবার BirdsVee খুললে একবার দেখায় (ঢাকা সময়)। BirdsVee বন্ধ থাকলেও ক্যালেন্ডার রিমাইন্ডার কাজ করে।", "Add a step… (paste a list to add many)": "ধাপ যোগ… (লিস্ট পেস্ট করলে অনেকগুলো)", "Show steps": "ধাপ দেখান", "Hide steps": "ধাপ লুকান", "6:00 am": "সকাল ৬টা", "7:00 am": "সকাল ৭টা", "8:00 am": "সকাল ৮টা", "9:00 am": "সকাল ৯টা", "10:00 am": "সকাল ১০টা"}); // v14
  Object.assign(BN, {"Help": "সাহায্য", "Help & guide": "সাহায্য ও গাইড", "How every part of BirdsVee works": "BirdsVee-র সব অংশ কীভাবে কাজ করে"}); // v12
  const BN143 = {"Upcoming": "সামনে", "Plan": "প্ল্যান", "Quick add to today": "আজকের জন্য দ্রুত যোগ করুন", "Add task": "কাজ যোগ করুন", "Add": "যোগ করুন", "Sections": "সেকশন", "⭐ Top 3 focus": "⭐ আজকের সেরা ৩", "Top 3 focus": "আজকের সেরা ৩", "Overdue": "সময় পার হয়ে গেছে", "🌙 Shut down the day": "🌙 আজকের মতো শেষ", "Shut down the day": "আজকের মতো শেষ", "Review, roll over, pick tomorrow's top 3": "একবার দেখে নিন, বাকি কাজ কালকে নিন, কালকের সেরা ৩ ঠিক করুন", "Edit task:": "কাজ এডিট:", "Edit task": "কাজ এডিট করুন", "✓ Done": "✓ হয়ে গেছে", "Done": "হয়ে গেছে", "Drag to reorder": "টেনে সাজান", "Work": "অফিস", "Finance": "টাকাপয়সা", "Learning": "পড়াশোনা", "P2 High": "P2 গুরুত্বপূর্ণ", "P4 Low": "P4 কম জরুরি", "High priority": "বেশি জরুরি", "Low priority": "কম জরুরি", "Priority": "গুরুত্ব", "Someday": "পরে কোনো সময়", "Due this week": "এই সপ্তাহে দিতে হবে", "By priority": "গুরুত্ব অনুযায়ী", "Filter tasks (try “bills”, “overdue”, “#work”)": "কাজ ফিল্টার করুন", "Filter tasks": "কাজ ফিল্টার করুন", "Filter by priority": "গুরুত্ব দিয়ে ফিল্টার", "Filter by category": "ক্যাটাগরি দিয়ে ফিল্টার", "👉 Swipe right to complete, 👈 left to delete. Hold or drag ⋮⋮ to reorder. Tap a task to edit.": "👉 ডানে সোয়াইপ করলে শেষ, 👈 বামে করলে ডিলিট। ⋮⋮ ধরে টেনে সাজান। এডিট করতে কাজে ট্যাপ করুন।", "Got it": "ঠিক আছে", "Completed": "শেষ হয়েছে", "Archive completed": "শেষগুলো আর্কাইভ করুন", "Projects": "প্রজেক্ট", "Quarter": "তিন মাস", "Top 3 priorities": "সবচেয়ে জরুরি ৩টি", "Schedule": "শিডিউল", "Mood": "মন কেমন", "Paused": "থেমে আছে", "On hold": "আপাতত বন্ধ", "Linked tasks": "যুক্ত কাজ", "Filter notes": "নোট ফিল্টার করুন", "Filter notes (try “meeting”, “#label”, “photo”)": "নোট ফিল্টার করুন", "Jot a quick note… (first line becomes the title)": "দ্রুত কিছু লিখুন… (প্রথম লাইনটা শিরোনাম হবে)", "Save note": "নোট সেভ করুন", "Edit note": "নোট এডিট করুন", "Share note": "নোট শেয়ার করুন", "Archive note": "নোট আর্কাইভ করুন", "Add image": "ছবি যোগ করুন", "Empty page": "ফাঁকা পেজ", "Agenda, notes, actions": "আলোচনা, নোট, যা করতে হবে", "Or start from a template": "অথবা টেমপ্লেট দিয়ে শুরু করুন", "💳 Renewals & payments": "💳 বিল ও পেমেন্ট", "Renewals & payments": "বিল ও পেমেন্ট", "Mark paid": "পরিশোধ হয়েছে", "Paid": "পরিশোধ", "Due soon": "শিগগির দিতে হবে", "Repeat": "রিপিট", "Repeats": "রিপিট", "Renews automatically": "অটো রিনিউ হয়", "Category": "ক্যাটাগরি", "Weekly": "প্রতি সপ্তাহে", "Monthly": "প্রতি মাসে", "Quarterly": "প্রতি ৩ মাসে", "Yearly": "প্রতি বছর", "🏠 Rent": "🏠 বাসা ভাড়া", "💡 Utility bill": "💡 বিদ্যুৎ/গ্যাস/পানির বিল", "🏦 Loan / EMI": "🏦 লোন / কিস্তি", "Appearance": "দেখার ধরন", "Light": "লাইট", "Dark": "ডার্ক", "Fixed scene": "একটি ছবি", "Pick a fixed scene": "একটি ছবি বাছুন", "Background dim & blur": "ব্যাকগ্রাউন্ড ঝাপসা করুন", "Accent colour": "প্রধান রং", "Default": "সাধারণ", "Greeting name": "শুভেচ্ছায় আপনার নাম", "Greet with “Assalamu alaikum” at dawn": "ভোরে “আসসালামু আলাইকুম” দিয়ে শুরু", "Today layout": "আজ পেজের লেআউট", "Compact": "ছোট করে", "Detailed adds the quote, progress ring and weekly stats.": "বিস্তারিত দিলে উক্তি, অগ্রগতি আর সপ্তাহের হিসাব দেখাবে।", "Turn on App Lock": "অ্যাপ লক চালু করুন", "Lock now": "এখনই লক করুন", "BirdsVee is locked": "BirdsVee লক করা আছে", "Use fingerprint or face": "ফিঙ্গারপ্রিন্ট বা ফেস লক ব্যবহার করুন", "Unlock with fingerprint / face": "ফিঙ্গারপ্রিন্ট / ফেস দিয়ে আনলক", "Lock again after leaving the app": "অ্যাপ থেকে বের হলে আবার লক হবে", "Immediately": "সাথে সাথে", "Full screen, offline, one tap from your home screen.": "ফুল স্ক্রিন, ইন্টারনেট ছাড়াই, হোম স্ক্রিন থেকে এক ট্যাপে।", "Add to Home Screen": "হোম স্ক্রিনে যোগ করুন", "Allow notifications": "নোটিফিকেশন চালু করুন", "Show prayer times on Today (Dhaka)": "আজ পেজে নামাজের সময় দেখান (ঢাকা)", "Hijri date adjustment": "হিজরি তারিখ ঠিক করুন", "Storage": "স্টোরেজ", "Keep data persistent": "ডেটা যেন মুছে না যায়", "Recovery copies": "রিকভারি কপি", "Erase and reset": "সব মুছে রিসেট", "Saved on this device. Export a backup anytime.": "এই ডিভাইসেই সেভ থাকে। যেকোনো সময় ব্যাকআপ নিন।", "Save": "সেভ", "Save and close": "সেভ করে বন্ধ করুন", "Saved": "সেভ হয়েছে", "Back": "পেছনে", "Next": "পরের", "Edit…": "এডিট…", "Remind me": "মনে করিয়ে দিন", "Roll over to tomorrow": "কালকে নিয়ে যান", "Move all to today": "সব আজকে নিন", "Plan the week": "সপ্তাহের প্ল্যান করুন", "Open project": "প্রজেক্ট খুলুন", "day streak": "দিন টানা", "No matches": "কিছু পাওয়া যায়নি", "Good afternoon": "শুভ দুপুর", "Good night": "শুভ রাত", "Rise and shine": "চলুন, শুরু করি", "One clear step at a time": "এক এক করে, ধীরে ধীরে", "Steady wins the day": "ধীরে হলেও নিয়মিত", "Time to wind down": "এবার একটু বিশ্রাম", "Wrap up and reflect": "গুছিয়ে নিন, একটু ভাবুন", "Finish light, rest well": "হালকা কাজ সেরে বিশ্রাম নিন", "Undo": "আনডু", "Restored": "ফিরিয়ে আনা হয়েছে", "Auto": "অটো", "Auto (Misc)": "অটো (অন্যান্য)", "Filter": "ফিল্টার", "Filter items": "আইটেম ফিল্টার", "Pick a task for priority 1": "১ নম্বরের জন্য কাজ বাছুন", "Pick a task for priority 2": "২ নম্বরের জন্য কাজ বাছুন", "Pick a task for priority 3": "৩ নম্বরের জন্য কাজ বাছুন", "Priority 1": "১ নম্বর", "Priority 2": "২ নম্বর", "Priority 3": "৩ নম্বর", "Mark priority 1 done": "১ নম্বর শেষ", "Mark priority 2 done": "২ নম্বর শেষ", "Mark priority 3 done": "৩ নম্বর শেষ", "Scenic": "ছবি", "Hark": "Hark", "Calm sky gradient, no photos.": "শান্ত আকাশি রং, ছবি ছাড়া।", "Microphone blocked": "মাইক্রোফোনের অনুমতি নেই", "Lists": "লিস্ট", "New list": "নতুন লিস্ট", "List": "লিস্ট", "peach": "পিচ", "Look back": "পেছনে ফিরে দেখা", "Loose ends": "বাকি কাজ", "Which 3 tasks would make today a good day?": "কোন ৩টা কাজ করলে আজকের দিনটা ভালো যাবে?", "Pick Top 3": "সেরা ৩ বাছুন", "Do today": "আজই করি", "Close the day": "আজকের মতো শেষ", "Nothing done yet today. Finish this in 5 minutes to get going.": "আজ এখনো কিছু শেষ হয়নি। ৫ মিনিটে এটা সেরে শুরু করুন।", "A good point to pause and reset.": "একটু থেমে নতুন করে শুরু করার ভালো সময়।", "Move them to tomorrow and pick tomorrow’s Top 3?": "কালকে নিয়ে কালকের সেরা ৩ ঠিক করবেন?", "Nice, one done": "দারুণ, একটা শেষ", "Moved to today": "আজকে আনা হলো", "Calm sky gradient.": "শান্ত আকাশি রং।", "Same design over a photo of the time of day.": "একই ডিজাইন, পেছনে সময়ের সাথে মিলিয়ে ছবি।"};
  Object.assign(BN, BN143); // 14.3 Bangladesh Bangla
  Object.assign(BN, { // 14.13 first run (F12), delete cloud data (F03), legal links (F04)
    "What should we call you?": "আপনাকে কী নামে ডাকব?",
    "Optional. It's used in the greeting; change it any time in Settings.": "ঐচ্ছিক। শুভেচ্ছায় এটি দেখাবে; সেটিংসে যেকোনো সময় বদলাতে পারবেন।",
    "Your name": "আপনার নাম", "Example items": "উদাহরণ আইটেম", "These are example items": "এগুলো উদাহরণ আইটেম",
    "They show how BirdsVee works. Clear them when you're ready to start.": "এগুলো দেখায় BirdsVee কীভাবে কাজ করে। শুরু করতে প্রস্তুত হলে মুছে দিন।",
    "Clear examples": "উদাহরণ মুছুন",
    "Removes only the example items BirdsVee started with that you haven't changed.": "BirdsVee-র শুরুর যে উদাহরণগুলো আপনি বদলাননি, শুধু সেগুলো মোছে।",
    "Delete my cloud data": "আমার ক্লাউড ডেটা মুছুন", "Delete your cloud data?": "আপনার ক্লাউড ডেটা মুছবেন?",
    "This removes the cloud copy and all daily snapshots, for every device that syncs with it. It can't be undone. The data on this device stays, unless you also tick the box below. Sync is turned off on this device afterwards, so it doesn't upload again. Your other devices keep what they have and stop syncing at their next check.":
      "এতে ক্লাউড কপি আর সব দৈনিক স্ন্যাপশট মুছে যাবে, যত ডিভাইস এর সাথে সিঙ্ক করে সবার জন্য। এটি আর ফেরানো যাবে না। নিচের বক্সে টিক না দিলে এই ডিভাইসের ডেটা থেকে যাবে। এরপর এই ডিভাইসে সিঙ্ক বন্ধ হবে, যাতে আবার আপলোড না হয়। অন্য ডিভাইসগুলোর ডেটা যেমন আছে থাকবে, পরের চেকে সেগুলোর সিঙ্কও বন্ধ হবে।",
    "Also clear the data on this device": "এই ডিভাইসের ডেটাও মুছুন", "Type DELETE to confirm": "নিশ্চিত করতে DELETE লিখুন",
    "Delete cloud data": "ক্লাউড ডেটা মুছুন", "Privacy": "গোপনীয়তা", "Terms": "শর্তাবলি", "Delete account": "অ্যাকাউন্ট মুছুন"
  });
  [["Save", "সেভ"], ["Skip", "এড়িয়ে যান"], ["Cancel", "বাতিল"]].forEach(([k, v]) => { if (BN[k] == null) BN[k] = v; });
  Object.assign(BN, { // 14.12 local-only reset (F09) and snapshot restore (F10)
    "Reset BirdsVee on this device only.": "শুধু এই ডিভাইসে BirdsVee রিসেট করুন।",
    "This erases all tasks, notes, goals and plans stored here, and removes the lock. Your cloud copy is not touched. Turn on Cloud sync in Settings to download it again, or import a backup.": "এতে এখানে রাখা সব কাজ, নোট, লক্ষ্য আর পরিকল্পনা মুছে যাবে, লকও উঠে যাবে। আপনার ক্লাউড কপিতে হাত দেওয়া হবে না। আবার নামাতে সেটিংসে ক্লাউড সিঙ্ক চালু করুন, অথবা একটি ব্যাকআপ ইমপোর্ট করুন।",
    "Restore from a cloud snapshot": "ক্লাউড স্ন্যাপশট থেকে ফেরত আনুন", "Send anyway": "তবুও পাঠান", "Get the cloud copy back": "ক্লাউড কপি ফেরত আনুন", "Cloud snapshots": "ক্লাউড স্ন্যাপশট"
  });
  const BN_WORDS = { Fajr: "ফজর", Sunrise: "সূর্যোদয়", Dhuhr: "জোহর", Asr: "আসর", Maghrib: "মাগরিব", Isha: "এশা", Dhaka: "ঢাকা",
    Jan: "জানু", Feb: "ফেব্রু", Mar: "মার্চ", Apr: "এপ্রি", May: "মে", Jun: "জুন", Jul: "জুলা", Aug: "আগ", Sep: "সেপ্টে", Sept: "সেপ্টে", Oct: "অক্টো", Nov: "নভে", Dec: "ডিসে",
    January: "জানুয়ারি", February: "ফেব্রুয়ারি", March: "মার্চ", April: "এপ্রিল", June: "জুন", July: "জুলাই", August: "আগস্ট", September: "সেপ্টেম্বর", October: "অক্টোবর", November: "নভেম্বর", December: "ডিসেম্বর",
    Monday: "সোমবার", Tuesday: "মঙ্গলবার", Wednesday: "বুধবার", Thursday: "বৃহস্পতিবার", Friday: "শুক্রবার", Saturday: "শনিবার", Sunday: "রবিবার",
    Muharram: "মুহাররম", Safar: "সফর", Rajab: "রজব", Ramadan: "রমজান", Shawwal: "শাওয়াল", AH: "হিজরি", Today: "আজ", Tomorrow: "আগামীকাল", Yesterday: "গতকাল", today: "আজ", tomorrow: "আগামীকাল" };
  const BN_HIJRI = [["Rabiʿ II", "রবিউস সানি"], ["Rabiʿ I", "রবিউল আউয়াল"], ["Jumada II", "জমাদিউস সানি"], ["Jumada I", "জমাদিউল আউয়াল"], ["Shaʿban", "শাবান"], ["Dhu al-Qiʿdah", "জিলকদ"], ["Dhu al-Hijjah", "জিলহজ"]];
  const bnDigits = (s) => s.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  const bnTime = (h, m, ap) => { h = +h; const H = ap === "pm" ? (h % 12) + 12 : h % 12; const w = H < 4 ? "রাত" : H < 6 ? "ভোর" : H < 12 ? "সকাল" : H < 15 ? "দুপুর" : H < 17 ? "বিকাল" : H < 20 ? "সন্ধ্যা" : "রাত"; return w + " " + h + ":" + m; };
  const N = "(\\d[\\d,]*)";
  const BN_PATTERNS = [
    [new RegExp("^" + N + " of " + N + " done today$"), "আজ $2টির মধ্যে $1টি শেষ"],
    [new RegExp("^" + N + " overdue tasks?$"), "$1টি কাজের সময় পার হয়েছে"],
    [new RegExp("^" + N + " payments overdue$"), "$1টি পেমেন্ট বাকি পড়েছে"],
    [new RegExp("^" + N + " payments due soon$"), "$1টি পেমেন্ট শিগগির"],
    [new RegExp("^" + N + " due soon$"), "$1টি শিগগির দিতে হবে"],
    [new RegExp("^\\+" + N + " more due soon\\.?$"), "আরও $1টি শিগগির"],
    [new RegExp("^" + N + " (?:notes?)$"), "$1টি নোট"], [new RegExp("^" + N + " open$"), "$1টি বাকি"], [new RegExp("^" + N + " results?$"), "$1টি ফলাফল"],
    [new RegExp("^" + N + " tasks?$"), "$1টি কাজ"], [new RegExp("^" + N + " ahead$"), "সামনে $1টি"], [new RegExp("^" + N + " recurring$"), "$1টি নিয়মিত"],
    [new RegExp("^🔥 " + N + "-day streak$"), "🔥 $1 দিন টানা"], [new RegExp("^" + N + "-day streak$"), "$1 দিন টানা"],
    [new RegExp("^in " + N + " days?$"), "$1 দিন পরে"], [new RegExp("^due in " + N + " days?$"), "$1 দিন পরে দিতে হবে"], [new RegExp("^" + N + " days? late\\.?$"), "$1 দিন দেরি"], [new RegExp("^" + N + " days? ago$"), "$1 দিন আগে"],
    [new RegExp("^in " + N + " h(?: " + N + " min)?$"), (m, h, mi) => h + " ঘণ্টা" + (mi ? " " + mi + " মিনিট" : "") + " পরে"], [new RegExp("^in " + N + " min$"), "$1 মিনিট পরে"],
    [new RegExp("^" + N + " min before$"), "$1 মিনিট আগে"], [/^1 h before$/, "১ ঘণ্টা আগে"], [/^🔔 (.+)$/, (m, a) => "🔔 " + bnPart(a)],
    [new RegExp("^(Achieved|Active|Paused|Done|Open) " + N + "$"), (m, a, n) => BN[a] + " " + n], [new RegExp("^Mood " + N + " of 5$"), "মেজাজ $1/৫"], [/^Copy error log \((\d+)\)$/, "এরর লগ কপি ($1)"],
    [/^(.+) ৳([\d,]+) due (.+)$/, (m, a, n, w) => a + " ৳" + bnDigits(n) + " · " + bnPart(w) + " দিতে হবে"],
    [/^Next up$/i, "এরপর"], [/^now$/, "এখন"], [/^overdue$/, "বাকি পড়েছে"], [/^Due soon$/, "শিগগির"],
    [/^Next: (.+?)( \(tomorrow\))?$/, (m, a, t) => "পরের নামাজ: " + bnPart(a) + (t ? " (আগামীকাল)" : "")],
    [/^Then (.+)$/, (m, a) => "এরপর " + bnPart(a)], [/^Isha was (.+)$/, (m, a) => "এশা ছিল " + bnPart(a)],
    [/^Now in Dhaka (.+)$/, (m, a) => "ঢাকায় এখন " + bnPart(a)], [/^Dhaka time$/, "ঢাকার সময়"],
    [/^Due (.+)$/, (m, a) => bnPart(a) + " দিতে হবে"], [/^due (.+)$/, (m, a) => bnPart(a) + " দিতে হবে"], [/^Overdue$/, "সময় পার হয়ে গেছে"],
    [/^Oldest: “(.+)”, (\d+) days? late\.$/, (m, a, n) => "সবচেয়ে পুরনো: “" + a + "”, " + bnDigits(n) + " দিন দেরি।"],
    [/^(Good morning|Good afternoon|Good evening|Good night|Assalamu alaikum|Rise and shine|Early start|Morning|Afternoon|Evening), (.+)$/, (m, a, n) => BN[a] + ", " + n],
    [/^All done today\. Alhamdulillah$/, "আজকের সব শেষ। আলহামদুলিল্লাহ"], [/^All done today\. Well earned rest$/, "আজকের সব শেষ। এবার বিশ্রাম"],
    [/^streak · finish one today$/, "ধারা · আজ একটি শেষ করুন"],
    [/^Complete: (.+)$/, "শেষ করুন: $1"], [/^Mark not done: (.+)$/, "আবার খুলুন: $1"], [/^Mark paid: (.+)$/, "পরিশোধ: $1"],
    [/^Prayer times for Dhaka, approximate\. Next: (.+) at (.+)$/, (m, a, t) => "ঢাকার নামাজের সময়, আনুমানিক। পরের নামাজ: " + bnPart(a) + " " + bnPart(t)]
  ];
  function bnWords(s) {
    BN_HIJRI.forEach((h) => { s = s.split(h[0]).join(h[1]); });
    s = s.replace(/\b(\d{1,2}):(\d\d) (am|pm)\b/g, (m, h, mi, ap) => bnTime(h, mi, ap));
    return s.replace(/\b[A-Za-z]+\b/g, (w) => (BN_WORDS[w] ? BN_WORDS[w] : w));
  }
  function bnPart(p) {
    const lead = p.match(/^\s*/)[0], tail = p.match(/\s*$/)[0], s = p.trim();
    if (!s) return p;
    let out = BN[s];
    if (out == null) for (const [re, to] of BN_PATTERNS) { if (re.test(s)) { out = s.replace(re, to); break; } }
    if (out == null) out = bnWords(s);
    if (!/[A-Za-z]/.test(out) || out !== s) out = /[A-Za-z]{2,}/.test(out.replace(/\b(?:P[1-4]|AM|PM|BirdsVee|PIN|JSON|ERASE|Ctrl|K|bKash|ics|json)\b/g, "")) ? out : bnDigits(out);
    return lead + out + tail;
  }
  function bnText(s) {
    if (!/[A-Za-z]/.test(s)) return /[0-9]/.test(s) ? bnDigits(s) : s;
    const t = s.replace(/\s+/g, " ").trim();
    if (BN[t] != null) return s.replace(t, BN[t]);
    if (t.indexOf(" · ") < 0) for (const [re, to] of BN_PATTERNS) if (re.test(t)) return bnPart(t);
    return t.indexOf(" · ") > -1 ? t.split(" · ").map(bnPart).join(" · ") : bnPart(s);
  }
  const lang = () => (settings.lang === "bn" ? "bn" : "en");
  function DLOC() { return settings.lang === "bn" ? "bn-BD" : "en-GB"; }
  const I18N_HARD = "script, style, svg, [data-noi18n], [lang=\"en\"]"; // never touched
  const I18N_USER = "textarea, [contenteditable], .x-task__title, .x-note, .x-next__t b, .x-ed, .x-sr__t, .x-glist b, .x-goal b, .x-lname, .x-lt, .x-lname-in"; // your own words: attributes only
  const I18N_ATTRS = ["placeholder", "aria-label", "title"];
  const i18nOrig = new Map(); // text node → original English; element → { attr: original }
  let i18nObs = null, i18nBusy = false;
  function i18nText(n) {
    const v = n.nodeValue; if (!v || !/[A-Za-z0-9]/.test(v)) return;
    const out = bnText(v); if (out === v) return;
    if (!i18nOrig.has(n)) i18nOrig.set(n, v);
    n.nodeValue = out;
  }
  function i18nAttrs(el) {
    I18N_ATTRS.forEach((a) => {
      const v = el.getAttribute(a); if (!v || !/[A-Za-z]/.test(v)) return;
      const out = bnText(v); if (out === v) return;
      const o = i18nOrig.get(el) || {}; if (!(a in o)) o[a] = v; i18nOrig.set(el, o);
      el.setAttribute(a, out);
    });
  }
  function i18nWalk(n) {
    if (n.nodeType === 3) { i18nText(n); return; }
    if (n.nodeType !== 1 || n.matches(I18N_HARD)) return;
    i18nAttrs(n);
    if (n.matches(I18N_USER)) return;
    for (let c = n.firstChild; c; c = c.nextSibling) i18nWalk(c);
  }
  function i18nNode(n) { // entry for a mutated node: skip it when it sits inside your own words or a hard-skip area
    const p = n.nodeType === 3 ? n.parentElement : n.parentElement || null;
    if (p && p.closest(I18N_HARD + ", " + I18N_USER)) { if (n.nodeType === 1 && !n.closest(I18N_HARD)) i18nAttrs(n); return; }
    i18nWalk(n);
  }
  function i18nApply(root) { if (i18nBusy) return; i18nBusy = true; try { i18nWalk(root || document.body); } finally { i18nBusy = false; } }
  function i18nRestore() {
    i18nOrig.forEach((v, n) => {
      if (!n.isConnected) return;
      if (n.nodeType === 3) n.nodeValue = v;
      else Object.keys(v).forEach((a) => { if (a === "#text") n.textContent = v[a]; else n.setAttribute(a, v[a]); });
    });
    i18nOrig.clear();
  }
  function i18nStart() {
    document.documentElement.lang = "bn";
    i18nApply(document.body);
    if (i18nObs || typeof MutationObserver === "undefined") return;
    i18nObs = new MutationObserver((ms) => {
      if (i18nBusy) return;
      i18nBusy = true;
      try {
        for (const m of ms) {
          if (m.type === "childList") m.addedNodes.forEach((x) => { if (x.isConnected) i18nNode(x); });
          else if (m.type === "characterData") i18nNode(m.target);
          else if (m.type === "attributes" && m.target.nodeType === 1) i18nAttrs(m.target);
        }
        if (i18nOrig.size > 8000) i18nOrig.forEach((v, n) => { if (!n.isConnected) i18nOrig.delete(n); });
      } finally { i18nBusy = false; }
    });
    i18nObs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
  }
  function i18nStop() { if (i18nObs) { i18nObs.disconnect(); i18nObs = null; } i18nRestore(); document.documentElement.lang = "en"; }
  function setLang(l) {
    settings.lang = l === "bn" ? "bn" : "en"; saveSettings();
    if (settings.lang === "bn") i18nStart(); else i18nStop();
    renderAll(); try { renderToday(); } catch (e) {}
    try { paintVer(); } catch (e) {}
    try { deskSync(); } catch (e) {}
  }
  if (settings.lang === "bn") i18nStart();


  /* ================= v10: Hark style, line icons, voice input ================= */
  const uiStyle = () => (settings.style === "scenic" ? "scenic" : "hark");
  function applyStyle() {
    root.classList.add("is-hark"); root.classList.toggle("is-scenic", uiStyle() === "scenic");
    const m = document.getElementById("themeMeta");
    if (m && uiStyle() === "hark") { const dark = root.getAttribute("data-theme") === "dark" || (root.getAttribute("data-theme") !== "light" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); m.setAttribute("content", dark ? "#121c2e" : "#c3d3e7"); }
  }
  function setStyle(v) { settings.style = v === "scenic" ? "scenic" : "hark"; saveSettings(); applyStyle(); }
  applyStyle();

  // Emoji used as interface icons don't render on every device (the "NO GLYPH" boxes). Swap them for line icons.
  // App-made icon slots are always swapped; elsewhere only a leading emoji in interface text, never your own words.
  const ICON_PATHS = {"pray": "M5 21v-9a7 7 0 0 1 14 0v9M3 21h18M12 5V2.5M10 21v-4a2 2 0 0 1 4 0v4", "alarm": "M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 9.5V13l2.5 1.8M5 3 2.5 5.5M19 3l2.5 2.5", "card": "M5.5 5h13A2.5 2.5 0 0 1 21 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5v-9A2.5 2.5 0 0 1 5.5 5zM3 10h18M7 15h3", "target": "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01", "pin": "M9 3.5h6l-1 5.5 3 3H7l3-3zM12 15v6", "star": "M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z", "moon": "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z", "cal": "M6 5h12a2.5 2.5 0 0 1 2.5 2.5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V7.5A2.5 2.5 0 0 1 6 5zM3.5 10h17M8 3v4M16 3v4", "archive": "M4.5 4h15A1.5 1.5 0 0 1 21 5.5v2A1.5 1.5 0 0 1 19.5 9h-15A1.5 1.5 0 0 1 3 7.5v-2A1.5 1.5 0 0 1 4.5 4zM5 9v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4", "trash": "M4 7h16M10 11v6M14 11v6M6 7l1 13a1.5 1.5 0 0 0 1.5 1.5h7A1.5 1.5 0 0 0 17 20l1-13M9 7V4h6v3", "bell": "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0", "bulb": "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z", "home": "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5", "tv": "M5 6h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM8 3l4 3 4-3", "bank": "M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20.5h18", "shield": "M12 3L5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6z", "school": "M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6", "receipt": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3", "fire": "M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.6 3-5.8 3.8-9.3 2.4 1.5 3.6 3.6 3.7 5.7 1-.8 1.6-2 1.8-3.4 2.1 1.8 3.7 4.3 3.7 7 0 3.5-2.5 6.2-6.5 6.2z", "inbox": "M3 13h5l1.5 3h5l1.5-3h5M5.5 5h13l2.5 8v6H3v-6z", "save": "M5 3h11l4 4v14H4V3zM8 3v5h8V3M8 21v-7h8v7", "folder": "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "note": "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5", "trophy": "M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6v4H9z", "sparkle": "M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18", "leaf": "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l7-7", "chart": "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6", "scale": "M12 4v16M7 20h10M5 8h14M5 8l-2.5 6a2.5 2.5 0 0 0 5 0zM19 8l-2.5 6a2.5 2.5 0 0 0 5 0z", "cart": "M3 4h2l2.4 11h11l2-8H6.3M9 20h.01M17 20h.01", "people": "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5", "place": "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "phone": "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z", "mail": "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 7l9 6 9-6", "money": "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "book": "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 1 2-2h13v2", "ticket": "M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4zM14 6v12", "tag": "M3 12V4h8l10 10-8 8zM7.5 8.5h.01", "user": "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0", "clock": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5H8", "image": "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM9 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 16l-5-5-9 9", "repeat": "M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3", "flag": "M5 21V4M5 4h11l-2 4 2 4H5", "checkc": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 12l3 3 5-6", "point": "M5 12h14M13 6l6 6-6 6"};
  const EMOJI_ICON = {"🕌": "pray", "⏰": "alarm", "💳": "card", "🎯": "target", "📌": "pin", "⭐": "star", "☆": "star", "🌙": "moon", "📅": "cal", "🗓": "cal", "🗄": "archive", "🗑": "trash", "🔔": "bell", "💡": "bulb", "🏠": "home", "📺": "tv", "🏦": "bank", "🛡": "shield", "🎓": "school", "🧾": "receipt", "🔥": "fire", "📥": "inbox", "💾": "save", "📁": "folder", "📝": "note", "🏆": "trophy", "🎉": "sparkle", "🌿": "leaf", "🌱": "leaf", "📈": "chart", "📊": "chart", "📉": "chart", "⚖": "scale", "🛒": "cart", "🤝": "people", "📍": "place", "📞": "phone", "✉": "mail", "💸": "money", "📖": "book", "🎟": "ticket", "🏷": "tag", "👤": "user", "🕘": "clock", "🖼": "image", "🔁": "repeat", "⚑": "flag", "✅": "checkc", "👉": "point"};
  const EMOJI_RE = new RegExp("^\\s*(" + Object.keys(EMOJI_ICON).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")\\uFE0F?(\\s*)");
  const ICON_SLOTS = ".x-ins__ic, .x-deen__ic, .x-ps__em, .x-bill__ic, .x-binit__ic, .x-sr__ic, .x-note__pin, .x-shutdown > span[aria-hidden]";
  const ICON_LEAD = ".x-sec__h b, .x-btn2, .x-pc, .x-meta > span, .x-toggle > span, .x-field > span"; // interface labels that may open with an emoji
  const ICON_ANY = new RegExp(Object.keys(EMOJI_ICON).map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"));
  function iconSvg(name) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "x-ic"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.setAttribute("data-ic", name);
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", ICON_PATHS[name]); s.appendChild(p);
    return s;
  }
  function iconText(t) { // t: text node starting with an icon emoji
    const m = t.nodeValue.match(EMOJI_RE); if (!m) return;
    const prev = t.previousSibling;
    t.nodeValue = t.nodeValue.slice(m[0].length);
    if (!(prev && prev.nodeType === 1 && prev.getAttribute && prev.getAttribute("data-ic"))) t.parentNode.insertBefore(iconSvg(EMOJI_ICON[m[1]]), t);
  }
  function iconEl(e) { // the first text child of an icon slot or label
    for (let c = e.firstChild; c; c = c.nextSibling) { if (c.nodeType === 3) { if (c.nodeValue.trim()) { if (EMOJI_RE.test(c.nodeValue)) iconText(c); return; } } else if (!(c.getAttribute && c.getAttribute("data-ic"))) return; }
  }
  const ICON_ALL = ICON_SLOTS + ", " + ICON_LEAD;
  function iconize(rootEl) {
    if (!rootEl) return;
    const el = rootEl.nodeType === 3 ? rootEl.parentElement : rootEl;
    if (!el || el.nodeType !== 1 || !ICON_ANY.test(el.textContent)) return;
    const own = el.closest(ICON_ALL); if (own) iconEl(own);
    el.querySelectorAll(ICON_ALL).forEach(iconEl);
  }
  let iconBusy = false;
  function iconStart() {
    iconize(document.body);
    if (typeof MutationObserver === "undefined") return;
    new MutationObserver((ms) => {
      if (iconBusy) return; iconBusy = true;
      try { for (const m of ms) { if (m.type === "childList") m.addedNodes.forEach((x) => { if (x.isConnected && (x.nodeType === 1 || x.nodeType === 3)) iconize(x); }); else if (m.target.isConnected) iconize(m.target); } }
      finally { iconBusy = false; }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  iconStart();

  // Voice input: dictate a task into the composer (Bangla when the interface is Bangla).
  (function () {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = $("capMic");
    if (!SR || !btn) return;
    btn.hidden = false;
    let rec = null;
    btn.onclick = () => {
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      try { rec = new SR(); } catch (e) { rec = null; return; }
      rec.lang = lang() === "bn" ? "bn-BD" : "en-US"; rec.interimResults = false; rec.maxAlternatives = 1;
      const inp = $("capInput"), base = inp.value.trim();
      rec.onresult = (ev) => { const said = Array.from(ev.results).map((r) => r[0].transcript).join(" ").trim(); if (said) { inp.value = (base ? base + " " : "") + said; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.focus(); } };
      rec.onerror = (ev) => { if (ev && (ev.error === "not-allowed" || ev.error === "service-not-allowed")) toast("Microphone blocked"); else if (ev && ev.error === "no-speech") toast("Didn't catch that"); };
      rec.onend = () => { rec = null; btn.setAttribute("aria-pressed", "false"); };
      btn.setAttribute("aria-pressed", "true"); toast("Listening…");
      try { rec.start(); } catch (e) { rec = null; btn.setAttribute("aria-pressed", "false"); }
    };
  })();

  /* ================= v11: Lists — shopping / buying checklists (Apple-Notes feel) with optional qty, price and a ৳ budget =================
     Data: state.lists = [{ id, name, budget (৳, 0 = none), items: [{ id, t, qty ("5 kg", free text), price (৳ per unit), done }], created, mod }].
     Line total = price × qty number (qty defaults to 1). Totals: planned (all items), bought (ticked), left = budget − planned. */
  /* ================= v13: UoM capture — any quantity / unit text, structured or free =================
     Free text:  "Rice 5 kg @ 80", "চাল ৫ কেজি", "দেড় কেজি চিনি", "2x500g coffee", "500 g x 2", "Eggs 2 dozen", "5 Nos. bulb",
                 "Rice 500 g @ 80/kg" (converted to 0.5 kg), "৳80 per kg", "কেজি ৮০ টাকা", "Oil 2 ltr total 360", "মোট ৪০০",
                 "Rice qty 5 kg rate 80", "Gas qty 2 cyl", "3 onions", "৫টা ডিম", "1/2 kg", "1½ kg", "5-6 kg".
     Structured: Excel/Sheets rows (tabs), CSV (comma / semicolon), markdown tables, "Item: Rice; Qty: 5; UoM: kg; Rate: 80",
                 with or without a header row (SL, Description, UoM, Qty, Rate, Amount …). Unknown units in a UoM column are kept as typed.
     Several items on one line: "Rice 5kg, Dal 2kg, Oil 1 ltr" / "চাল, ডাল, তেল". */
  const LST_N = "[0-9০-৯]+(?:[.,][0-9০-৯]+)?"; // kept for older callers
  const lstAscii = (s) => String(s).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  const UVF = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
  const UW = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, half: 0.5, quarter: 0.25,
    "এক": 1, "দুই": 2, "দু": 2, "তিন": 3, "চার": 4, "পাঁচ": 5, "ছয়": 6, "ছয়": 6, "ছ": 6, "সাত": 7, "আট": 8, "নয়": 9, "নয়": 9, "দশ": 10, "এগারো": 11, "বারো": 12,
    "আধা": 0.5, "আধ": 0.5, "দেড়": 1.5, "দেড়": 1.5, "আড়াই": 2.5, "আড়াই": 2.5, "সোয়া": 1.25, "সোয়া": 1.25, "পৌনে": 0.75 };
  Object.keys(UW).forEach((k) => { const n = k.normalize("NFC"); if (n !== k) { UW[n] = UW[k]; } });
  const UWEN = "(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|quarter)(?=\\s)";
  const UWORDS = Object.keys(UW).filter((k) => /[^\x00-\x7f]/.test(k)).sort((a, b) => b.length - a.length).join("|");
  // A number as typed: "1 1/2", "1/2", "1,25,000", "1,250", "1.5", ".5", "1,5", "1½", "½"
  const UNUM = "(?:\\d+\\s\\d+/\\d+|\\d+/\\d+|\\d{1,3}(?:,\\d{2})*,\\d{3}(?:\\.\\d+)?|\\d*\\.\\d+|\\d+,\\d{1,2}(?!\\d)|\\d+[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])";
  const UNUMR = UNUM + "(?:\\s?(?:-|–|~|to)\\s?" + UNUM + ")?"; // range "5-6"
  const UNUMW = "(?:" + UNUMR + "|(?:সাড়ে|সাড়ে)\\s?(?:\\d+|" + UWORDS + ")|" + UWORDS + "|" + UWEN + ")";
  function lstNumVal(str) {
    let s = lstAscii(String(str == null ? "" : str).normalize("NFC")).trim().toLowerCase();
    if (!s) return NaN;
    let m = s.match(/^(?:সাড়ে|সাড়ে)\s?(.+)$/); if (m) { const v = lstNumVal(m[1]); return isFinite(v) ? v + 0.5 : NaN; }
    if (UW[s] != null) return UW[s];
    s = s.split(/\s?(?:-|–|~|\bto\b)\s?/)[0];
    m = s.match(/^(\d+)\s(\d+)\/(\d+)$/); if (m) return +m[3] ? +m[1] + m[2] / m[3] : NaN;
    m = s.match(/^(\d+)\/(\d+)$/); if (m) return +m[2] ? m[1] / m[2] : NaN;
    m = s.match(/^(\d*)([½¼¾⅓⅔⅛])$/); if (m) return (+m[1] || 0) + UVF[m[2]];
    if (/^\d{1,3}(?:,\d{2})*,\d{3}(?:\.\d+)?$/.test(s)) return parseFloat(s.replace(/,/g, ""));
    if (/^\d+,\d{1,2}$/.test(s)) return parseFloat(s.replace(",", "."));
    const n = parseFloat(s.replace(/,/g, ""));
    return isFinite(n) ? n : NaN;
  }
  const lstNum = (s) => { const m = lstAscii(String(s == null ? "" : s)).match(new RegExp(UNUM)); const n = m ? lstNumVal(m[0]) : NaN; return isFinite(n) && n > 0 ? n : 0; };
  const fmtQ = (n) => String(Math.round(n * 1000) / 1000);
  // ---- units: [canonical, kind, factor to base (g / ml / pcs), rank, aliases]. rank 3 count/pack, 2 weight/volume, 1 length/area/time, 0 spec (stays in the name)
  const UNITS = [
    ["kg", "w", 1000, 2, "kg|kgs|kilo|kilos|kilogram|kilograms|kilogramme|kilogrammes|k.g|kg.s"], ["কেজি", "w", 1000, 2, "কেজি|কেজী|কে.জি|কিলো|কিলোগ্রাম"],
    ["g", "w", 1, 2, "g|gm|gms|gram|grams|gramme|grammes|gr|grm|grms"], ["গ্রাম", "w", 1, 2, "গ্রাম|গ্রা"],
    ["mg", "w", 0.001, 2, "mg|mgs|milligram|milligrams"], ["মিলিগ্রাম", "w", 0.001, 2, "মিলিগ্রাম"],
    ["ton", "w", 1e6, 2, "ton|tons|tonne|tonnes|m.t|mt"], ["টন", "w", 1e6, 2, "টন"], ["quintal", "w", 1e5, 2, "quintal|quintals|qtl"],
    ["lb", "w", 453.592, 2, "lb|lbs|pound|pounds"], ["পাউন্ড", "w", 453.592, 2, "পাউন্ড"], ["oz", "w", 28.3495, 2, "oz|ounce|ounces"],
    ["maund", "w", 37324, 2, "maund|maunds|mound"], ["মণ", "w", 37324, 2, "মণ|মন"], ["seer", "w", 933.1, 2, "seer|seers"], ["সের", "w", 933.1, 2, "সের"],
    ["পোয়া", "w", 233.3, 2, "পোয়া|পোয়া|পোয়া"], ["ছটাক", "w", 58.3, 2, "ছটাক"], ["ভরি", "w", 11.664, 2, "ভরি|তোলা|vori|bhori|tola"],
    ["ltr", "v", 1000, 2, "l|lt|ltr|ltrs|lit|litre|litres|liter|liters"], ["লিটার", "v", 1000, 2, "লিটার|লি"],
    ["ml", "v", 1, 2, "ml|mls|millilitre|millilitres|milliliter|milliliters|cc"], ["মিলি", "v", 1, 2, "মিলি|এমএল|মিলিলিটার"],
    ["gallon", "v", 3785.41, 2, "gallon|gallons|gal"], ["গ্যালন", "v", 3785.41, 2, "গ্যালন"],
    ["cup", "v", 240, 2, "cup|cups"], ["কাপ", "v", 240, 2, "কাপ"], ["tbsp", "v", 15, 2, "tbsp|tablespoon|tablespoons"], ["tsp", "v", 5, 2, "tsp|teaspoon|teaspoons"], ["চামচ", "v", 5, 2, "চামচ"],
    ["cft", "cv", 1, 1, "cft|cuft|cu.ft|cubic feet|cubic foot"], ["cum", "cv", 35.3147, 1, "cum|cu.m|m3|m³|cubic meter|cubic metre|cubic meters|cubic metres"],
    ["pcs", "c", 1, 3, "pc|pcs|pce|pces|piece|pieces|nos|no|nr|ea|each|item|items|number|numbers"], ["unit", "c", 1, 3, "unit|units"],
    ["dozen", "c", 12, 3, "dozen|dozens|doz|dz"], ["gross", "c", 144, 3, "gross"], ["pair", "c", 2, 3, "pair|pairs|pr|prs"],
    ["set", "c", 1, 3, "set|sets"], ["kit", "c", 1, 3, "kit|kits"], ["lot", "c", 1, 3, "lot|lots"], ["job", "c", 1, 3, "job|jobs"], ["LS", "c", 1, 3, "ls|l.s|lump sum|lumpsum"],
    ["পিস", "c", 1, 3, "পিস|পিচ|পিছ|পিস্"], ["টি", "c", 1, 3, "টি"], ["টা", "c", 1, 3, "টা"], ["খানা", "c", 1, 3, "খানা|খান"], ["ডজন", "c", 12, 3, "ডজন"], ["হালি", "c", 4, 3, "হালি"],
    ["জোড়া", "c", 2, 3, "জোড়া|জোড়া|জোড়"], ["সেট", "c", 1, 3, "সেট"], ["ইউনিট", "c", 1, 3, "ইউনিট"],
    ["pkt", "p", 1, 3, "pkt|pkts|packet|packets|pack|packs|pk|pks"], ["box", "p", 1, 3, "box|boxes|bx"], ["ctn", "p", 1, 3, "ctn|ctns|carton|cartons"],
    ["case", "p", 1, 3, "case|cases"], ["bag", "p", 1, 3, "bag|bags"], ["sack", "p", 1, 3, "sack|sacks"], ["bottle", "p", 1, 3, "bottle|bottles|btl|btls"],
    ["can", "p", 1, 3, "can|cans"], ["tin", "p", 1, 3, "tin|tins"], ["jar", "p", 1, 3, "jar|jars"], ["tube", "p", 1, 3, "tube|tubes"], ["roll", "p", 1, 3, "roll|rolls"],
    ["ream", "p", 1, 3, "ream|reams|rim|rims"], ["bundle", "p", 1, 3, "bundle|bundles|bdl|bdls"], ["coil", "p", 1, 3, "coil|coils"], ["drum", "p", 1, 3, "drum|drums"],
    ["barrel", "p", 1, 3, "barrel|barrels"], ["bucket", "p", 1, 3, "bucket|buckets|pail|pails"], ["sachet", "p", 1, 3, "sachet|sachets"], ["strip", "p", 1, 3, "strip|strips"],
    ["tab", "p", 1, 3, "tab|tabs|tablet|tablets"], ["capsule", "p", 1, 3, "capsule|capsules|cap|caps"], ["vial", "p", 1, 3, "vial|vials"], ["ampoule", "p", 1, 3, "ampoule|ampoules|ampule|ampules"],
    ["sheet", "p", 1, 3, "sheet|sheets"], ["bar", "p", 1, 3, "bar|bars"], ["loaf", "p", 1, 3, "loaf|loaves"], ["bunch", "p", 1, 3, "bunch|bunches"], ["tray", "p", 1, 3, "tray|trays"],
    ["crate", "p", 1, 3, "crate|crates"], ["cyl", "p", 1, 3, "cyl|cyls|cylinder|cylinders"], ["pad", "p", 1, 3, "pad|pads"], ["cone", "p", 1, 3, "cone|cones"],
    ["প্যাকেট", "p", 1, 3, "প্যাকেট|প্যাক|প্যাকেট"], ["বক্স", "p", 1, 3, "বক্স|বাক্স"], ["কার্টন", "p", 1, 3, "কার্টন"], ["বস্তা", "p", 1, 3, "বস্তা"], ["ব্যাগ", "p", 1, 3, "ব্যাগ"],
    ["বোতল", "p", 1, 3, "বোতল"], ["ক্যান", "p", 1, 3, "ক্যান"], ["টিন", "p", 1, 3, "টিন"], ["কৌটা", "p", 1, 3, "কৌটা|কৌটো"], ["বয়াম", "p", 1, 3, "বয়াম|বয়াম"], ["টিউব", "p", 1, 3, "টিউব"],
    ["রোল", "p", 1, 3, "রোল"], ["রিম", "p", 1, 3, "রিম"], ["বান্ডিল", "p", 1, 3, "বান্ডিল"], ["ড্রাম", "p", 1, 3, "ড্রাম"], ["বালতি", "p", 1, 3, "বালতি"], ["পাতা", "p", 1, 3, "পাতা"],
    ["ট্যাবলেট", "p", 1, 3, "ট্যাবলেট"], ["শিট", "p", 1, 3, "শিট"], ["আঁটি", "p", 1, 3, "আঁটি|আটি"], ["ছড়া", "p", 1, 3, "ছড়া|ছড়া"], ["ট্রে", "p", 1, 3, "ট্রে"], ["সিলিন্ডার", "p", 1, 3, "সিলিন্ডার"],
    ["m", "l", 1, 1, "m|mtr|mtrs|meter|meters|metre|metres"], ["মিটার", "l", 1, 1, "মিটার"], ["cm", "l", 0.01, 1, "cm|cms"], ["km", "l", 1000, 1, "km|kms"],
    ["ft", "l", 0.3048, 1, "ft|feet|foot|fts"], ["ফুট", "l", 0.3048, 1, "ফুট"], ["rft", "l", 0.3048, 1, "rft|r.ft|rmt|running feet|running foot"],
    ["yard", "l", 0.9144, 1, "yard|yards|yd|yds"], ["গজ", "l", 0.9144, 1, "গজ"], ["হাত", "l", 0.4572, 1, "হাত"],
    ["sft", "a", 1, 1, "sft|sqft|sq ft|sq.ft|sq.ft.|square feet|square foot"], ["sqm", "a", 10.7639, 1, "sqm|sq m|sq.m|m2|m²|square meter|square metre|square meters|square metres"],
    ["শতক", "a", 435.6, 1, "শতক|শতাংশ|decimal|decimals"], ["কাঠা", "a", 720, 1, "কাঠা|katha"], ["বিঘা", "a", 14400, 1, "বিঘা|bigha"], ["acre", "a", 43560, 1, "acre|acres"],
    ["hr", "t", 1, 1, "hr|hrs|hour|hours"], ["ঘণ্টা", "t", 1, 1, "ঘণ্টা|ঘন্টা"], ["day", "t", 24, 1, "day|days"], ["দিন", "t", 24, 1, "দিন"],
    ["month", "t", 720, 1, "month|months|mo|mos"], ["মাস", "t", 720, 1, "মাস"], ["year", "t", 8760, 1, "year|years|yr|yrs"], ["বছর", "t", 8760, 1, "বছর"],
    ["mm", "s", 0.001, 0, "mm"], ["inch", "s", 0.0254, 0, "inch|inches|ইঞ্চি"], ["gsm", "s", 1, 0, "gsm"], ["W", "s", 1, 0, "w|watt|watts|kw|kva|va"], ["V", "s", 1, 0, "v|volt|volts"],
    ["mAh", "s", 1, 0, "mah"], ["GB", "s", 1, 0, "gb|tb|mb"], ["HP", "s", 1, 0, "hp"], ["MP", "s", 1, 0, "mp"], ["Hz", "s", 1, 0, "hz|rpm"],
  ];
  const UKEY = (s) => String(s).normalize("NFC").toLowerCase().replace(/[.\s]/g, "");
  const UMAP = {};
  const UALIAS = [];
  UNITS.forEach((u) => u[4].normalize("NFC").split("|").forEach((a) => { const k = UKEY(a); if (!UMAP[k]) UMAP[k] = { c: u[0], k: u[1], f: u[2], r: u[3] }; UALIAS.push(a); }));
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const UU = "(?:" + UALIAS.sort((a, b) => b.length - a.length).map((a) => reEsc(a).replace(/\\\./g, "\\.?").replace(/ /g, "\\s?")).join("|") + ")\\.?";
  const unitOf = (s) => UMAP[UKEY(String(s).replace(/\.$/, ""))] || null;
  const UB = "(^|[^A-Za-z0-9\\u0980-\\u09FF.,/])"; // left edge (capture 1)
  const UE = "(?=$|[^A-Za-z0-9\\u0980-\\u09FF])";  // right edge
  const UMONEY_PRE = "(?:৳|tk\\.?|taka|bdt|rs\\.?|টাকা)";
  const UMONEY_SUF = "(?:৳|tk\\.?|taka|bdt|টাকা|/-)";
  const UFIRST = { kg: 1, "কেজি": 1, g: 1, "গ্রাম": 1, ltr: 1, "লিটার": 1, ml: 1, pcs: 1, "পিস": 1, dozen: 1, "ডজন": 1, "হালি": 1, pkt: 1, "প্যাকেট": 1, box: 1, bottle: 1, bag: 1, ctn: 1, "বস্তা": 1, maund: 1, "মণ": 1, ton: 1 };
  // Header words → column role
  function colRole(h) {
    const s = lstAscii(String(h || "")).toLowerCase().replace(/[^a-z0-9\u0980-\u09ff/#' ]+/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return "";
    if (/^(sl|s ?l ?no|sl no|s\/n|sn|serial|serial no|no|#|ক্রমিক|ক্রমিক নং|ক্র নং|ক্র)$/.test(s)) return "sl";
    if (/(total|amount|amt|value|subtotal|মোট|সর্বমোট)/.test(s)) return "total";
    if (/(price|rate|cost|mrp|দর|দাম|মূল্য)/.test(s)) return "price";
    if (/^(qty|q'?ty|qnty|qtty|quantity|req qty|required qty|order qty|পরিমাণ|পরিমান|সংখ্যা)$/.test(s) || /^(qty|quantity|পরিমাণ)\b/.test(s)) return "qty";
    if (/^(unit|units|uom|u ?o ?m|u\/m|um|unit of measure|unit of measurement|measure|measurement|একক)$/.test(s)) return "unit";
    if (/^(item|items|item name|item description|description|desc|particulars|product|product name|material|material description|name|goods|article|specification|details|বিবরণ|পণ্য|পণ্যের নাম|নাম|আইটেম|মালামাল|মালের নাম)$/.test(s)) return "name";
    if (/^(remarks?|note|notes|brand|মন্তব্য)$/.test(s)) return "skip";
    if (/^(description|item|product|material|particular|goods|specification)/.test(s)) return "name";
    return "";
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  // Turn a qty number + unit into the stored text
  const qtyText = (n, unitC, raw) => (n == null ? "" : (raw && /[-–~]|to/.test(raw) ? lstAscii(raw).replace(/\s?(?:-|–|~|to)\s?/, "-") : fmtQ(n)) + (unitC ? " " + unitC : ""));
  function finish(o) {
    // o: { t, n, unit (canonical or raw), raw, mult, price, punit, total }
    let n = o.n, unit = o.unit || "", price = o.price || 0, raw = o.raw;
    if (o.punit) { // price per unit: give the qty that unit, or convert between kg/g, ltr/ml …
      const pu = unitOf(o.punit) || { c: o.punit, k: "", f: 1 };
      const qu = unit ? unitOf(unit) : null;
      if (n == null) { n = null; }
      else if (!unit) unit = pu.c;
      else if (qu && pu.k && qu.k === pu.k && qu.c !== pu.c && !o.mult) { n = (n * qu.f) / pu.f; unit = pu.c; raw = null; }
      else if (qu && pu.k && qu.k === pu.k && o.mult) { price = r2(price * (n * qu.f) / pu.f); } // "2 × 500 g @ 80/kg" → price per pack
    }
    if (o.total && !price) price = r2(o.total / ((o.mult || n) > 0 ? (o.mult || n) : 1));
    let qty = "";
    if (o.mult) qty = fmtQ(o.mult) + " × " + (n != null ? fmtQ(n) + (unit ? " " + unit : "") : unit);
    else if (n != null) qty = qtyText(n, unit, raw);
    else if (unit && o.unitOnly) qty = "1 " + unit;
    return { t: o.t, qty: qty.slice(0, 24), price: price > 0 ? price : 0 };
  }
  function cleanName(s) {
    return String(s).replace(/\(\s*\)|\[\s*\]|\{\s*\}/g, " ").replace(/\s+/g, " ")
      .replace(/^[\s,;:@=+*x×\-–—|/]+|[\s,;:@=+*×\-–—|/]+$/g, "").replace(/\s(?:of|for|at|x|@|=|এর)$/i, "").trim();
  }
  // Words that are units only sometimes ("iPhone 15 case", "Gate 5 no"): accept at the start of the line, before "of", or attached ("5l")
  const UAMB = new Set(["case", "can", "bar", "set", "lot", "job", "cap", "pad", "tin", "cone", "kit", "day", "month", "year", "item", "number", "no", "ea", "each", "pr", "mo", "unit", "foot", "hour", "tab", "m", "l", "v", "w", "lb", "pk"]);
  function unitOk(a, mm) {
    const al = UKEY(mm[3].replace(/\.$/, "")), start = mm.index + mm[1].length, end = mm.index + mm[0].length, rest = a.slice(end);
    if (/^\s?(?:ac|a\.c|এসি)\b/i.test(rest)) return false; // "1.5 ton AC"
    if (!UAMB.has(al)) return true;
    if (!a.slice(0, start).trim()) return true;
    if (/^\s?of\b/i.test(rest)) return true;
    if (al.length === 1 || al === "lb" || al === "pk") { const between = mm[0].slice(mm[0].indexOf(mm[2]) + mm[2].length, mm[0].lastIndexOf(mm[3])); return !/\s/.test(between) || !rest.trim(); }
    return false;
  }
  // ---- free text ----
  function parseFree(src) {
    let s = src, a = lstAscii(src);
    const cut = (i, len) => { s = s.slice(0, i) + " " + s.slice(i + len); a = a.slice(0, i) + " " + a.slice(i + len); };
    const take = (re) => { const m = a.match(re); if (!m) return null; const lead = (m[1] || "").length; cut(m.index + lead, m[0].length - lead); return m; };
    const o = { t: "", n: null, unit: "", raw: null, mult: 0, price: 0, punit: "", total: 0 };
    const MON = "(?:@\\s*)?(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?";
    let m;
    // labelled values: qty 5 kg / uom: cyl / rate 80 / total 400 / unit price: 80
    if ((m = take(new RegExp(UB + "(?:unit price|unit rate|u\\.?\\s?price|price|rate|cost|mrp|দর|দাম|একক মূল্য|মূল্য)\\s*[:=\\-]?\\s*(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?(?:\\s?(?:/|per|প্রতি)\\s?(" + UU + "))?" + UE, "i")))) { o.price = lstNumVal(m[2]); if (m[3]) o.punit = m[3]; }
    if ((m = take(new RegExp(UB + "(?:total(?:\\s(?:price|amount|cost))?|amount|amt|subtotal|সর্বমোট|মোট(?:\\s(?:মূল্য|দাম|টাকা))?)\\s*[:=\\-]?\\s*(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?" + UE, "i")))) o.total = lstNumVal(m[2]);
    if (!o.total && (m = take(new RegExp(UB + "(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?\\s?(?:total|in total|মোট)" + UE, "i")))) o.total = lstNumVal(m[2]);
    if (!o.total && (m = take(new RegExp("(^|\\s)=\\s*(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?" + UE, "i")))) o.total = lstNumVal(m[2]);
    let lq = null;
    if ((m = take(new RegExp(UB + "(?:qty|q'?ty|qnty|qtty|quantity|পরিমাণ|পরিমান)\\s*[:=\\-]?\\s*(" + UNUMW + ")\\s?(" + UU + "|[A-Za-z\\u0980-\\u09FF]{1,10}\\.?(?=\\s*(?:$|[,;|)])))?" + UE, "i")))) lq = m;
    let lu = null;
    if ((m = take(new RegExp(UB + "(?:uom|u\\.o\\.m\\.?|unit of measure(?:ment)?|unit|একক)\\s*[:=]\\s*([A-Za-z\\u0980-\\u09FF.]{1,12})" + UE, "i")))) lu = m[2].replace(/\.$/, "");
    // price per unit: 80/kg, ৳80 per kg, @80/kg, 80 tk/kg, per kg 80, প্রতি কেজি ৮০, কেজি ৮০ টাকা, ৮০ টাকা কেজি, 80 each, ৮০ টাকা করে
    if (!o.price) {
      const pats = [
        [new RegExp(UB + MON + "\\s?(?:/|per|প্রতি)\\s?(" + UU + ")" + UE, "i"), 2, 3],
        [new RegExp(UB + "(?:per|প্রতি)\\s?(" + UU + ")\\s?(?:@\\s*)?(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?" + UE, "i"), 3, 2],
        [new RegExp(UB + "(" + UU + ")\\s?(?:@\\s*)?(?:" + UMONEY_PRE + "\\s?(" + UNUM + ")|(" + UNUM + ")\\s?" + UMONEY_SUF + ")" + UE, "i"), -1, 2],
        [new RegExp(UB + "(?:" + UMONEY_PRE + "\\s?(" + UNUM + ")|(" + UNUM + ")\\s?" + UMONEY_SUF + ")\\s?(" + UU + ")" + UE, "i"), -2, 4],
        [new RegExp(UB + MON + "\\s?(?:each|ea|apiece|a piece|per piece|per pc|করে|প্রতিটি|প্রতি পিস)" + UE, "i"), 2, 0],
        [new RegExp(UB + "(?:each|per piece|per pc|প্রতিটি|প্রতি পিস)\\s?" + MON + UE, "i"), 2, 0],
      ];
      for (const [re, ni, ui] of pats) {
        const mm = a.match(re); if (!mm) continue;
        // "5 kg 400 tk" must not read as "kg 400 tk": skip a unit that is the tail of a qty
        if (ni === -1) { const before = a.slice(0, mm.index + mm[1].length); if (new RegExp(UNUMW + "\\s?$", "i").test(before)) continue; }
        if (ni === -2) { const after = a.slice(mm.index + mm[0].length); if (/^\s?\d/.test(after)) continue; }
        const lead = mm[1].length; cut(mm.index + lead, mm[0].length - lead);
        o.price = lstNumVal(ni === -1 ? (mm[3] || mm[4]) : ni === -2 ? (mm[2] || mm[3]) : mm[ni]);
        if (ui) o.punit = mm[ui];
        break;
      }
    }
    // plain price
    if (!o.price) {
      const pats = [
        new RegExp(UB + "@\\s*(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?" + UE, "i"),
        new RegExp(UB + UMONEY_PRE + "\\s?(" + UNUM + ")" + UE, "i"),
        new RegExp(UB + "(" + UNUM + ")\\s?" + UMONEY_SUF + UE, "i"),
      ];
      for (const re of pats) { if ((m = take(re))) { o.price = lstNumVal(m[2]); break; } }
    }
    // quantity
    if (lq) {
      o.n = lstNumVal(lq[2]); o.raw = lq[2];
      if (lq[3]) { const u = unitOf(lq[3]); o.unit = u ? u.c : lq[3].replace(/\.$/, ""); }
    }
    if (o.n == null || !isFinite(o.n)) {
      o.n = null;
      // multipack: 2x500g, 2 × 1 kg, 500 g x 2, 3 packs x 500 g, 2 bags of 25 kg
      const mp = [
        [new RegExp(UB + "(" + UNUM + ")\\s?[x×*]\\s?(" + UNUM + ")\\s?(" + UU + ")" + UE, "i"), (x) => [x[2], x[3], x[4], ""]],
        [new RegExp(UB + "(" + UNUM + ")\\s?(" + UU + ")\\s?[x×*]\\s?(" + UNUM + ")" + UE, "i"), (x) => [x[4], x[2], x[3], ""]],
        [new RegExp(UB + "(" + UNUMW + ")\\s?(" + UU + ")\\s?(?:x|×|\\*|of)\\s?(" + UNUM + ")\\s?(" + UU + ")" + UE, "i"), (x) => [x[2], x[4], x[5], x[3]]],
      ];
      for (const [re, f] of mp) {
        const mm = a.match(re); if (!mm) continue;
        const [cnt, num, un, pack] = f(mm), u = unitOf(un), pk = pack ? unitOf(pack) : null;
        if (!u || u.r === 0 || (pack && (!pk || pk.r < 3))) continue;
        cut(mm.index + mm[1].length, mm[0].length - mm[1].length);
        o.mult = lstNumVal(cnt); o.n = lstNumVal(num); o.unit = u.c + (pk ? " " + pk.c : "");
        break;
      }
    }
    if (o.n == null) {
      // every "number unit" (and "kg 5") candidate; best rank wins: count/pack > weight/volume > length/area/time; specs (80 gsm, 1.5 ton AC… ) stay in the name
      const cands = [];
      let re = new RegExp(UB + "\\(?\\s?(" + UNUMW + ")\\s?(" + UU + ")\\s?\\)?" + UE, "gi"), mm;
      while ((mm = re.exec(a))) { const u = unitOf(mm[3]); if (u && u.r > 0 && isFinite(lstNumVal(mm[2])) && unitOk(a, mm)) cands.push({ i: mm.index + mm[1].length, len: mm[0].length - mm[1].length, n: lstNumVal(mm[2]), raw: mm[2], u, ord: cands.length }); re.lastIndex = mm.index + Math.max(1, mm[0].length); }
      if (!cands.length) {
        re = new RegExp(UB + "(" + UU + ")\\s?(" + UNUM + ")" + UE, "gi");
        while ((mm = re.exec(a))) { const u = unitOf(mm[2]); if (u && UFIRST[u.c]) { cands.push({ i: mm.index + mm[1].length, len: mm[0].length - mm[1].length, n: lstNumVal(mm[3]), raw: mm[3], u, ord: 0 }); break; } }
      }
      if (cands.length) {
        cands.sort((x, y) => y.u.r - x.u.r || x.ord - y.ord);
        const c = cands[0]; cut(c.i, c.len);
        o.n = c.n; o.raw = c.raw; o.unit = c.u.c;
        // pack size: "400 gm pkt", "25 kg bag x 2", "1 kg packet 2" → count of packs × size
        if (c.u.k === "w" || c.u.k === "v") {
          const pm = a.slice(c.i).match(new RegExp("^\\s*(" + UU + ")" + UE + "(?:\\s*(?:[x×*]\\s?)?(" + UNUM + ")" + UE + ")?", "i"));
          const pk = pm && unitOf(pm[1]);
          if (pk && pk.k === "p") { cut(c.i, pm[0].length); o.unit = c.u.c + " " + pk.c; o.mult = pm[2] ? lstNumVal(pm[2]) : 1; }
        }
        // the other candidate of the pair "25 kg bag x 2" style: a remaining bare multiplier
        const mx = a.match(new RegExp(UB + "(?:[x×*]\\s?(" + UNUM + ")|(" + UNUM + ")\\s?[x×])" + UE, "i"));
        if (mx && !(o.mult && o.mult !== 1)) { cut(mx.index + mx[1].length, mx[0].length - mx[1].length); o.mult = lstNumVal(mx[2] || mx[3]); }
      }
    }
    if (o.n == null) {
      if ((m = take(new RegExp(UB + "[x×*]\\s?(" + UNUM + ")" + UE, "i"))) || (m = take(new RegExp(UB + "(" + UNUM + ")\\s?[x×]" + UE, "i")))) { o.n = lstNumVal(m[2]); }
    }
    if (o.n == null && (o.price || o.total || lu)) { // "Milk 2 @ 90"
      const mm = a.match(new RegExp("\\s(" + UNUMR + ")\\s*$"));
      if (mm) { o.n = lstNumVal(mm[1]); o.raw = mm[1]; cut(mm.index, mm[0].length); }
    }
    if (o.n == null) { // "3 onions", "২ ডিম"
      const mm = a.match(new RegExp("^\\s*(\\d{1,3}(?:\\.\\d+)?|[½¼¾])\\s+(?=[A-Za-z\\u0980-\\u09FF])"));
      if (mm) { o.n = lstNumVal(mm[1]); cut(mm.index, mm[0].length); }
    }
    if (lu) { const u = unitOf(lu); o.unit = u ? u.c : lu; if (o.n == null) o.unitOnly = true; }
    if (o.n != null && !isFinite(o.n)) o.n = null;
    o.t = cleanName(s);
    return o;
  }
  // ---- one structured row (cells) with an optional header map ----
  const isNumCell = (c) => new RegExp("^\\s*(?:@\\s*)?(?:" + UMONEY_PRE + "\\s?)?(" + UNUM + ")(?:\\s?" + UMONEY_SUF + ")?\\s*$", "i").exec(lstAscii(c));
  const isMoneyCell = (c) => new RegExp("^\\s*(?:@\\s*" + UMONEY_PRE + "?|" + UMONEY_PRE + ")\\s?" + UNUM + "\\s*$|^\\s*" + UNUM + "\\s?" + UMONEY_SUF + "\\s*$", "i").test(lstAscii(c));
  const isQtyCell = (c) => new RegExp("^\\s*(" + UNUMW + ")\\s?(" + UU + ")\\s*$", "i").exec(lstAscii(c));
  const isUnitCell = (c) => { const t = String(c).trim(); return t && unitOf(t) && !/\d/.test(t) ? unitOf(t) : null; };
  function parseRow(cells, cols) {
    cells = cells.map((c) => String(c == null ? "" : c).trim());
    const o = { t: "", n: null, unit: "", raw: null, mult: 0, price: 0, punit: "", total: 0 };
    if (cols) {
      const get = (role) => { const i = cols.indexOf(role); return i >= 0 && i < cells.length ? cells[i] : ""; };
      const names = cols.map((r, i) => (r === "name" ? cells[i] : "")).filter(Boolean);
      o.t = names.join(" ");
      const q = get("qty"), u = get("unit");
      let qm;
      if (q && (qm = isQtyCell(q))) { o.n = lstNumVal(qm[1]); o.raw = qm[1]; const uu = unitOf(qm[2]); o.unit = uu ? uu.c : qm[2]; }
      else if (q) { const v = lstNumVal(q); if (isFinite(v)) { o.n = v; o.raw = q; } }
      if (u) { const uu = unitOf(u); o.unit = uu ? uu.c : u.replace(/\.$/, "").slice(0, 12); if (o.n == null) o.unitOnly = true; }
      const p = get("price"), tt = get("total");
      if (p) { const v = lstNum(p); if (v) o.price = v; const pu = lstAscii(p).match(new RegExp("(?:/|per)\\s?(" + UU + ")\\s*$", "i")); if (pu && !o.unit) o.punit = pu[1]; }
      if (tt) { const v = lstNum(tt); if (v) o.total = v; }
      if (!o.t) { const f = parseFree(cells.filter((c, i) => !cols[i] || cols[i] === "name").join(" ")); o.t = f.t; }
      return o;
    }
    // no header: guess by shape. Serial first, then name text; numbers in order: qty, price, total.
    let i0 = 0;
    if (cells.length > 2 && /^\s*#?\d{1,4}[.)]?\s*$/.test(lstAscii(cells[0])) && !isNumCell(cells[1]) && !isQtyCell(cells[1])) i0 = 1;
    const nums = [], names = [];
    let unitIdx = -1, qtyIdx = -1;
    for (let i = i0; i < cells.length; i++) {
      const c = cells[i]; if (!c) continue;
      let qm;
      if ((qm = isQtyCell(c)) && o.n == null) { o.n = lstNumVal(qm[1]); o.raw = qm[1]; const uu = unitOf(qm[2]); o.unit = uu ? uu.c : qm[2]; qtyIdx = i; continue; }
      const uu = isUnitCell(c); if (uu && !o.unit) { o.unit = uu.c; unitIdx = i; continue; }
      const nm = isNumCell(c); if (nm) { nums.push({ i, v: lstNumVal(nm[1]), money: isMoneyCell(c) }); continue; }
      names.push({ i, c });
    }
    nums.forEach((x) => {
      if (o.n == null && !x.money) { o.n = x.v; o.raw = String(x.v); qtyIdx = x.i; }
      else if (!o.price) o.price = x.v;
      else if (!o.total) o.total = x.v;
    });
    if (o.price && o.total && o.n && Math.abs(o.price * o.n - o.total) > 0.01) o.total = 0;
    // an unknown short word right next to the qty is its unit ("5, Cyl", "Lot, 2")
    if (!o.unit && qtyIdx >= 0) {
      const nb = names.find((x) => Math.abs(x.i - qtyIdx) === 1 && /^[A-Za-z\u0980-\u09FF.]{1,6}$/.test(x.c) && names.length > 1);
      if (nb) { o.unit = nb.c.replace(/\.$/, ""); names.splice(names.indexOf(nb), 1); }
    }
    o.t = names.map((x) => x.c).join(", ");
    if (!o.t) o.t = "";
    return o;
  }
  const splitCells = (line) => {
    if (/\t/.test(line)) return line.split("\t");
    if (/^\s*\|.*\|\s*$/.test(line)) return line.trim().replace(/^\||\|$/g, "").split("|");
    if (/;/.test(line)) return line.split(";");
    if (/\|/.test(line)) return line.split("|");
    return /,/.test(line) ? splitCSV(line) : [line];
  };
  function splitCSV(line) { // commas, but not inside quotes or thousands ("1,250")
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { q = !q; continue; }
      if (ch === "," && !q && !(/\d/.test(lstAscii(line[i - 1] || "")) && /\d/.test(lstAscii(line[i + 1] || "")))) { out.push(cur); cur = ""; continue; }
      cur += ch;
    }
    out.push(cur);
    return out;
  }
  const stripBullet = (raw) => String(raw || "").replace(/^\s*(?:[-*•–·▪►☐☑✓✔]\s*)?(?:\[[ xX✓]?\]\s*)?(?:\(?\d{1,3}[.)]\s+(?=\D))?/, "").replace(/\s+/g, " ").trim();
  // Header row? ≥2 cells name a role and none is a number.
  function headerOf(cells) {
    const roles = cells.map(colRole);
    const hits = roles.filter((r) => r && r !== "sl" && r !== "skip").length;
    if (hits >= 2 && !cells.some((c) => /[0-9০-৯]/.test(c))) return roles;
    return null;
  }
  // One pasted / typed line → items. ctx carries the header map across lines.
  function parseListLine(raw, ctx) {
    ctx = ctx || {};
    const line = String(raw || "").normalize("NFC").replace(/\r/g, "");
    if (!line.trim() || /^\s*\|?\s*:?-{2,}/.test(line) || /^[\s|:\-+=_]+$/.test(line)) return [];
    const done = /^\s*(?:[-*•]\s*)?\[[xX✓]\]|^\s*[☑✓✔]/.test(line);
    const tabbed = /\t/.test(line) || /^\s*\|.*\|\s*$/.test(line);
    let cells = splitCells(tabbed ? line : stripBullet(line));
    if (cells.length > 1) {
      const h = headerOf(cells); if (h) { ctx.cols = h; return []; }
      // key: value cells → a header map of their own
      const kv = cells.map((c) => c.match(/^\s*([^:=]{1,24})\s*[:=]\s*(.*)$/));
      if (kv.filter((x) => x && colRole(x[1])).length >= 2) {
        const cols = kv.map((x) => (x ? colRole(x[1]) || "name" : "name"));
        return [Object.assign(finish(parseRow(kv.map((x, i) => (x ? x[2] : cells[i])), cols)), { done })];
      }
      if (ctx.cols) return [Object.assign(finish(parseRow(cells, ctx.cols)), { done })];
      if (cells.some((c) => /[0-9০-৯]/.test(c) && /^\s*(?:qty|q'?ty|qnty|quantity|rate|price|unit price|cost|total|amount|amt|uom|unit|পরিমাণ|পরিমান|দর|দাম|মূল্য|মোট)(?=[\s:=]|$)/i.test(c)))
        return [Object.assign(finish(parseFree(stripBullet(cells.join(" ")))), { done })];
      const bare = cells.some((c) => c.trim() && (isNumCell(c) || isUnitCell(c) || isQtyCell(c)));
      if (tabbed || bare) return [Object.assign(finish(parseRow(cells, null)), { done })];
      // several items on one line: "Rice 5kg, Dal 2kg" / "চাল, ডাল, তেল" (3+ items, or 2 that both carry a qty)
      const parts = cells.map((c) => c.trim()).filter(Boolean);
      const withQ = parts.filter((c) => { const f = parseFree(c); return f.t && (f.n != null || f.price); }).length;
      if (parts.length >= 3 || (parts.length === 2 && withQ === 2)) return parts.map((c) => Object.assign(finish(parseFree(c)), { done }));
    }
    const s = stripBullet(line);
    return [Object.assign(finish(parseFree(s)), { done })];
  }
  function parseListItem(raw) {
    const r = parseListLine(raw, {})[0];
    const out = r ? { t: r.t, qty: r.qty, price: r.price } : { t: "", qty: "", price: 0 };
    if (!out.t) { out.t = stripBullet(raw) || String(raw || "").trim(); if (!r || !r.qty) { out.qty = ""; out.price = 0; } }
    out.t = out.t.slice(0, 200);
    return out;
  }
  // Typed into the Quantity field: "দেড় কেজি" → "1.5 কেজি", "5 Nos." → "5 pcs"; anything else is kept as typed.
  function lstNormQty(v) {
    const t = String(v || "").normalize("NFC").trim(); if (!t) return "";
    const m = lstAscii(t).match(new RegExp("^\\s*(" + UNUMW + ")\\s?(" + UU + ")?\\s*$", "i"));
    if (m) { const n = lstNumVal(m[1]); const u = m[2] ? unitOf(m[2]) : null; if (isFinite(n)) return qtyText(n, u ? u.c : "", m[1]).slice(0, 24); }
    const p = parseFree(t);
    if (p.n != null && !p.t) return finish(p).qty || t.slice(0, 24);
    return t.slice(0, 24);
  }
  // Number used for the line total: the pack count of "2 × 500 g", 1.5 for "দেড় কেজি", 0.5 for "1/2 kg"; 1 when there is none.
  const lstQtyNum = (q) => {
    const s = lstAscii(q || "").trim(); if (!s) return 1;
    const m = s.match(new RegExp("(?:^|\\s)(" + UNUMW + ")(?=\\s|$|[^\\d])", "i"));
    const n = m ? lstNumVal(m[1]) : NaN;
    return isFinite(n) && n > 0 ? n : 1;
  };
  const lstLine = (i) => (i.price ? Math.round(i.price * lstQtyNum(i.qty) * 100) / 100 : 0);
  function normListItem(i) { return { id: String(i.id || uid()), t: String(i.t || "").slice(0, 200).trim(), qty: String(i.qty || "").slice(0, 24).trim(), price: numOr0(i.price), done: !!i.done }; }
  function normList(l) {
    const items = (Array.isArray(l.items) ? l.items : []).filter((i) => i && typeof i === "object").map(normListItem).filter((i) => i.t);
    return { id: String(l.id || uid()), name: String(l.name || "").slice(0, 80).trim() || "List", budget: numOr0(l.budget), items, created: +l.created || Date.now(), mod: +l.mod || +l.created || Date.now() };
  }
  const lists = () => (Array.isArray(state.lists) ? state.lists : (state.lists = []));
  const findList = (id) => lists().find((l) => l.id === id) || null;
  function listTotals(l) {
    let plan = 0, bought = 0, done = 0;
    l.items.forEach((i) => { const v = lstLine(i); plan += v; if (i.done) { bought += v; done++; } });
    plan = Math.round(plan * 100) / 100; bought = Math.round(bought * 100) / 100;
    return { plan, bought, done, n: l.items.length, left: l.budget ? Math.round((l.budget - plan) * 100) / 100 : null };
  }
  const isBn = () => lang() === "bn";
  const LT = (en, bn) => (isBn() ? bn : en);
  const lnum = (s) => (isBn() ? bnDigits(String(s)) : String(s));
  const ltk = (n) => lnum(fmtMoney(Math.abs(n) >= 100 ? Math.round(n) : n, "BDT"));
  const LSVG = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" /></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>',
    tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2" /><circle cx="10" cy="20" r="1.3" /><circle cx="17" cy="20" r="1.3" /></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4" /><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></svg>',
    undo: '<svg viewBox="0 0 24 24"><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg>',
    clear: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>',
    wallet: '<svg viewBox="0 0 24 24"><path d="M4 7a2 2 0 0 1 2-2h11v4" /><path d="M4 7v10a2 2 0 0 0 2 2h13V9H6a2 2 0 0 1-2-2z" /><circle cx="15.5" cy="14" r="1" /></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6" /></svg>',
  };
  let lstEdit = "", lstBudgetEdit = false, lstFocusAdd = false, lstShare = false;
  function lstMoneyLine(l, T) {
    const parts = [];
    if (T.n) parts.push(LT(T.done + " of " + T.n + " bought", lnum(T.n) + "টির মধ্যে " + lnum(T.done) + "টি কেনা"));
    if (l.budget) parts.push(T.left >= 0 ? LT(ltk(T.left) + " left", ltk(T.left) + " বাকি") : '<span class="over">' + LT(ltk(-T.left) + " over budget", "বাজেটের চেয়ে " + ltk(-T.left) + " বেশি") + "</span>");
    return parts.join(" · ");
  }
  function lstBar(l, T) {
    if (l.budget) { const p = Math.min(100, Math.round((T.plan / l.budget) * 100)); return '<span class="x-lbar' + (T.left < 0 ? " is-over" : "") + '" aria-hidden="true"><i style="width:' + p + '%"></i></span>'; }
    if (T.n) return '<span class="x-lbar" aria-hidden="true"><i style="width:' + Math.round((T.done / T.n) * 100) + '%"></i></span>';
    return "";
  }
  function lstItemHTML(l, i) {
    if (lstEdit === i.id) {
      return '<li class="x-ledit" data-iid="' + esc(i.id) + '">' +
        '<label class="x-field"><span>' + LT("Item", "আইটেম") + '</span><input class="x-input" data-f="t" value="' + esc(i.t) + '" maxlength="200" enterkeyhint="done" /></label>' +
        '<div class="x-ledit__row"><label class="x-field"><span>' + LT("Quantity", "পরিমাণ") + '</span><input class="x-input" data-f="qty" value="' + esc(i.qty) + '" placeholder="' + LT("2 kg", "২ কেজি") + '" maxlength="24" enterkeyhint="done" /></label>' +
        '<label class="x-field"><span>' + LT("Price each (৳)", "প্রতিটির দাম (৳)") + '</span><input class="x-input" data-f="price" type="number" inputmode="decimal" min="0" step="any" value="' + (i.price || "") + '" placeholder="0" enterkeyhint="done" /></label></div>' +
        '<div class="x-ledit__btns"><button type="button" class="x-lbtn x-lbtn--danger" data-act="del-item">' + LT("Delete", "মুছুন") + '</button><button type="button" class="x-lbtn" data-act="cancel-edit">' + LT("Cancel", "বাতিল") + '</button><button type="button" class="x-lbtn" data-act="save-item" style="background:var(--accent);color:var(--accent-on,#fff);border-color:transparent">' + LT("Save", "সেভ") + "</button></div></li>";
    }
    const v = lstLine(i);
    const q = [i.qty ? lnum(i.qty) : "", i.price ? ltk(i.price) + (i.qty && lstQtyNum(i.qty) !== 1 ? LT(" each", " করে") : "") : ""].filter(Boolean).join(" · ");
    return '<li class="x-litem' + (i.done ? " is-done" : "") + '" data-iid="' + esc(i.id) + '">' +
      '<button type="button" class="x-lchk" role="checkbox" aria-checked="' + i.done + '" aria-label="' + esc((i.done ? LT("Bought: ", "কেনা: ") : LT("Mark bought: ", "কেনা হয়েছে: ")) + i.t) + '">' + LSVG.tick + "</button>" +
      '<button type="button" class="x-ltext" data-act="edit" aria-label="' + esc(LT("Edit ", "এডিট ") + i.t) + '"><span class="x-lt">' + esc(i.t) + "</span>" + (q ? '<span class="x-lq">' + esc(q) + "</span>" : "") + "</button>" +
      (v ? '<span class="x-lsum">' + ltk(v) + "</span>" : "") + "</li>";
  }
  var lstReady; // renderLists can be called during start-up before this block has run
  function renderLists() {
    if (!lstReady) { dirty.lists = true; return; }
    const wrap = $("listWrap"); if (!wrap) return;
    const all = lists();
    let l = settings.listOpen ? findList(settings.listOpen) : null;
    if (settings.listOpen && !l) { settings.listOpen = ""; saveSettings(); }
    const open = all.length ? all.reduce((a, x) => a + x.items.filter((i) => !i.done).length, 0) : 0;
    const cnt = $("listCount"); if (cnt) cnt.textContent = all.length ? LT(all.length + (all.length === 1 ? " list" : " lists") + " · " + open + " to buy", lnum(all.length) + "টি লিস্ট · " + lnum(open) + "টি কেনা বাকি") : "";
    if (!l) {
      let h = '<div class="x-lists">';
      if (!all.length) {
        h += '<div class="x-lempty"><span class="x-lempty__ic" aria-hidden="true">' + LSVG.cart + "</span><b>" + LT("No lists yet", "এখনো কোনো লিস্ট নেই") + "</b><p>" +
          LT("Plan bazar, office supplies or anything you buy together, with quantity, price and a budget.", "বাজার, অফিসের জিনিস বা একসাথে যা কিনবেন—পরিমাণ, দাম আর বাজেটসহ পরিকল্পনা করুন।") +
          '</p><button type="button" class="x-lnew" data-act="new-list">' + LSVG.plus + LT("New list", "নতুন লিস্ট") + "</button></div>";
      } else {
        all.slice().sort((a, b) => b.mod - a.mod).forEach((x) => {
          const T = listTotals(x), meta = lstMoneyLine(x, T) || LT("Empty", "খালি");
          h += '<button type="button" class="x-lcard" data-open="' + esc(x.id) + '"><span class="x-lcard__top"><b class="x-lname">' + esc(x.name) + '</b><span class="x-lcard__sum">' + (T.plan ? ltk(T.plan) : "") + '</span></span><span class="x-lmeta">' + meta + (x.budget ? " · " + LT("budget ", "বাজেট ") + ltk(x.budget) : "") + "</span>" + lstBar(x, T) + "</button>";
        });
        h += '<button type="button" class="x-lnew" data-act="new-list">' + LSVG.plus + LT("New list", "নতুন লিস্ট") + "</button>";
      }
      wrap.innerHTML = h + "</div>";
      return;
    }
    const T = listTotals(l), openI = l.items.filter((i) => !i.done), doneI = l.items.filter((i) => i.done);
    let h = '<div class="x-list" data-lid="' + esc(l.id) + '">';
    h += '<div class="x-lhead"><button type="button" class="x-icon" data-act="back" aria-label="' + LT("All lists", "সব লিস্ট") + '">' + LSVG.back + '</button><input class="x-lname-in" id="lName" value="' + esc(l.name) + '" maxlength="80" aria-label="' + LT("List name", "লিস্টের নাম") + '" enterkeyhint="done" /></div>';
    h += '<div class="x-ltot" aria-live="polite"><div class="x-ltot__big"><b>' + ltk(T.plan) + "</b><small>" + LT("Total", "মোট") + "</small></div>" +
      '<div class="x-ltot__row"><span>' + LT("Bought ", "কেনা ") + "<b>" + ltk(T.bought) + "</b></span><span>" + LT("Still to buy ", "কেনা বাকি ") + "<b>" + ltk(Math.round((T.plan - T.bought) * 100) / 100) + "</b></span>" +
      (l.budget ? "<span>" + LT("Budget ", "বাজেট ") + "<b>" + ltk(l.budget) + "</b></span>" + (T.left >= 0 ? "<span>" + LT("Left ", "বাকি ") + "<b>" + ltk(T.left) + "</b></span>" : '<span class="over">' + LT("Over by ", "বেশি ") + ltk(-T.left) + "</span>") : "") + "</div>" + lstBar(l, T);
    if (lstBudgetEdit) h += '<div class="x-lbud"><input class="x-input" id="lBudget" type="number" inputmode="decimal" min="0" step="any" value="' + (l.budget || "") + '" placeholder="' + LT("Budget in ৳", "বাজেট (৳)") + '" aria-label="' + LT("Budget in taka", "বাজেট (টাকা)") + '" enterkeyhint="done" /><button type="button" class="x-lbtn" data-act="save-budget">' + LT("Save", "সেভ") + "</button></div>";
    h += "</div>";
    h += '<div class="x-lacts x-noswipe">' +
      '<button type="button" class="x-lbtn" data-act="budget">' + LSVG.wallet + (l.budget ? LT("Budget", "বাজেট") : LT("Set budget", "বাজেট দিন")) + "</button>" +
      (doneI.length ? '<button type="button" class="x-lbtn" data-act="uncheck">' + LSVG.undo + LT("Uncheck all", "সব আনচেক") + "</button>" : "") +
      (doneI.length ? '<button type="button" class="x-lbtn" data-act="clear-done">' + LSVG.clear + LT("Clear bought", "কেনাগুলো সরান") + "</button>" : "") +
      (l.items.length ? '<button type="button" class="x-lbtn" data-act="share" aria-expanded="' + lstShare + '">' + LSVG.share + LT("Share", "শেয়ার") + "</button>" : "") +
      '<button type="button" class="x-lbtn x-lbtn--danger" data-act="del-list">' + LT("Delete list", "লিস্ট মুছুন") + "</button></div>";
    if (lstShare && l.items.length) h += shareListHTML(l);
    h += '<div class="x-lbox"><ul class="x-litems">' + openI.map((i) => lstItemHTML(l, i)).join("") + "</ul>" +
      '<div class="x-ladd"><span class="x-lchk" aria-hidden="true"></span><label class="sr" for="lAdd">' + LT("Add item", "আইটেম যোগ করুন") + '</label><input id="lAdd" autocomplete="off" enterkeyhint="enter" placeholder="' + LT("Add item, e.g. Rice 5 kg @ 80", "আইটেম লিখুন, যেমন চাল ৫ কেজি @ ৮০") + '" /></div></div>';
    if (!l.items.length) h += '<p class="x-lhint">' + LT("Type an item and press Enter for the next one. Add a quantity (2 kg, x3) and a price (@ 80 or ৳80) if you like. Paste several lines to add them all.", "আইটেম লিখে Enter চাপুন, পরেরটা লিখুন। চাইলে পরিমাণ (২ কেজি, x3) আর দাম (@ ৮০ বা ৳৮০) দিন। কয়েক লাইন পেস্ট করলে সবগুলো যোগ হবে।") + "</p>";
    if (doneI.length) h += '<details class="x-lbox x-lbought"' + (settings.listBoughtOpen === false ? "" : " open") + '><summary>' + LSVG.chev + LT("Bought", "কেনা হয়েছে") + " (" + lnum(doneI.length) + ")<span>" + ltk(T.bought) + '</span></summary><ul class="x-litems">' + doneI.map((i) => lstItemHTML(l, i)).join("") + "</ul></details>";
    wrap.innerHTML = h + "</div>";
    if (lstEdit) { const f = wrap.querySelector('.x-ledit input[data-f="t"]'); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }
    else if (lstBudgetEdit) { try { $("lBudget").focus({ preventScroll: true }); } catch (e) {} }
    else if (lstFocusAdd) { try { $("lAdd").focus({ preventScroll: true }); } catch (e) {} }
    lstFocusAdd = false;
  }
  function touchList(l) { l.mod = Date.now(); save(); }
  function openList(id) { settings.listOpen = id; saveSettings(); lstEdit = ""; lstShare = false; lstBudgetEdit = false; renderLists(); try { window.scrollTo(0, 0); } catch (e) {} syncHistory(); }
  function closeList() { settings.listOpen = ""; saveSettings(); lstEdit = ""; lstShare = false; lstBudgetEdit = false; renderLists(); }
  function newList(name) {
    const l = normList({ name: name || LT("New list", "নতুন লিস্ট") });
    lists().unshift(l); save();
    openList(l.id);
    const n = $("lName"); if (n) { try { n.focus({ preventScroll: true }); n.select(); } catch (e) {} }
    return l;
  }
  function addListItems(l, text) {
    const lines = String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    let n = 0;
    const ctx = {};
    lines.forEach((s) => parseListLine(s, ctx).forEach((p) => { if (!p.t) { p.t = stripBullet(s).slice(0, 200); p.qty = ""; p.price = 0; } if (p.t) { l.items.push(normListItem(Object.assign({ id: uid() }, p))); n++; } }));
    if (n) touchList(l);
    return n;
  }
  function listText(l) {
    const T = listTotals(l), row = (i) => (i.done ? "☑ " : "☐ ") + i.t + (i.qty ? " — " + i.qty : "") + (i.price ? " × ৳" + i.price + " = " + fmtMoney(lstLine(i), "BDT") : "");
    const out = [l.name].concat(l.items.filter((i) => !i.done).map(row), l.items.filter((i) => i.done).map(row));
    if (T.plan) out.push("", "Total " + fmtMoney(T.plan, "BDT") + (l.budget ? " (budget " + fmtMoney(l.budget, "BDT") + ")" : ""));
    return out.join("\n");
  }
  // Share: explicit WhatsApp / Messenger / Telegram / SMS / Email / Copy buttons, plus the phone's own share sheet when there is one.
  function copyText(text) {
    const fallback = () => { try { const ta = document.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; } };
    return new Promise((res) => { try { navigator.clipboard.writeText(text).then(() => res(true), () => res(fallback())); } catch (e) { res(fallback()); } });
  }
  function shareTargets(text) {
    const t = encodeURIComponent(text);
    return [
      ["whatsapp", "WhatsApp", "https://wa.me/?text=" + t],
      ["messenger", "Messenger", ""],
      ["telegram", "Telegram", "https://t.me/share/url?url=" + encodeURIComponent(" ") + "&text=" + t],
      ["sms", LT("SMS", "এসএমএস"), "sms:?body=" + t],
      ["email", LT("Email", "ইমেইল"), "mailto:?subject=" + encodeURIComponent(text.split("\n")[0]) + "&body=" + t],
    ];
  }
  function shareListVia(l, how) {
    const text = listText(l);
    if (how === "copy") { copyText(text).then((ok) => toast(ok ? LT("List copied", "লিস্ট কপি হয়েছে") : LT("Couldn't copy", "কপি করা গেল না"))); return; }
    if (how === "more") { if (navigator.share) navigator.share({ title: l.name, text }).catch(() => {}); return; }
    if (how === "messenger") {
      // Messenger has no "share this text" link: use the phone's share sheet (Messenger is in it), else copy and open Messenger.
      if (navigator.share) { navigator.share({ title: l.name, text }).catch(() => {}); return; }
      copyText(text).then(() => { toast(LT("Copied. Paste it in Messenger", "কপি হয়েছে, মেসেঞ্জারে পেস্ট করুন")); try { window.open("https://www.messenger.com/", "_blank", "noopener"); } catch (e) {} });
      return;
    }
  }
  function shareListHTML(l) {
    const text = listText(l);
    let h = '<div class="x-lshare x-noswipe" role="group" aria-label="' + LT("Share list", "লিস্ট শেয়ার") + '">';
    shareTargets(text).forEach(([k, label, href]) => {
      h += href ? '<a class="x-lbtn x-lshare--' + k + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>" : '<button type="button" class="x-lbtn x-lshare--' + k + '" data-act="share-via" data-how="' + k + '">' + label + "</button>";
    });
    h += '<button type="button" class="x-lbtn" data-act="share-via" data-how="copy">' + LT("Copy", "কপি") + "</button>";
    if (navigator.share) h += '<button type="button" class="x-lbtn" data-act="share-via" data-how="more">' + LT("More…", "আরও…") + "</button>";
    return h + "</div>";
  }
  function saveItemEdit(l, li) {
    const i = l.items.find((x) => x.id === li.dataset.iid); if (!i) return;
    const t = li.querySelector('[data-f="t"]').value.trim();
    if (!t) { l.items = l.items.filter((x) => x !== i); }
    else { i.t = t.slice(0, 200); i.qty = lstNormQty(li.querySelector('[data-f="qty"]').value); i.price = numOr0(lstNum(li.querySelector('[data-f="price"]').value)); }
    lstEdit = ""; touchList(l); renderLists();
  }
  (function () {
    const wrap = $("listWrap"); if (!wrap) return;
    wrap.addEventListener("click", (e) => {
      const card = e.target.closest("[data-open]"); if (card) { openList(card.dataset.open); return; }
      const lid = settings.listOpen, l = lid ? findList(lid) : null;
      const chk = e.target.closest(".x-litem .x-lchk");
      if (chk && l) { const i = l.items.find((x) => x.id === chk.closest("li").dataset.iid); if (i) { i.done = !i.done; touchList(l); vibrate(8); renderLists(); } return; }
      const b = e.target.closest("[data-act]"); if (!b) return;
      const act = b.dataset.act;
      if (act === "new-list") { newList(); return; }
      if (!l) return;
      if (act === "back") closeList();
      else if (act === "edit") { lstEdit = b.closest("li").dataset.iid; lstBudgetEdit = false; renderLists(); }
      else if (act === "cancel-edit") { lstEdit = ""; renderLists(); }
      else if (act === "save-item") saveItemEdit(l, b.closest("li"));
      else if (act === "del-item") {
        const li = b.closest("li"), idx = l.items.findIndex((x) => x.id === li.dataset.iid); if (idx < 0) return;
        const [gone] = l.items.splice(idx, 1); lstEdit = ""; touchList(l); renderLists();
        toast(LT("Item deleted", "আইটেম মুছে গেছে"), LT("Undo", "ফিরিয়ে আনুন"), () => { l.items.splice(Math.min(idx, l.items.length), 0, gone); touchList(l); renderLists(); });
      }
      else if (act === "budget") { lstBudgetEdit = !lstBudgetEdit; lstEdit = ""; renderLists(); }
      else if (act === "save-budget") { l.budget = numOr0(lstNum($("lBudget").value)); lstBudgetEdit = false; touchList(l); renderLists(); }
      else if (act === "uncheck") { const was = l.items.filter((i) => i.done).map((i) => i.id); l.items.forEach((i) => { i.done = false; }); touchList(l); renderLists(); toast(LT("All unchecked", "সব আনচেক হয়েছে"), LT("Undo", "ফিরিয়ে আনুন"), () => { l.items.forEach((i) => { if (was.indexOf(i.id) > -1) i.done = true; }); touchList(l); renderLists(); }); }
      else if (act === "clear-done") { const before = l.items.slice(); l.items = l.items.filter((i) => !i.done); touchList(l); renderLists(); toast(LT("Bought items cleared", "কেনা আইটেম সরানো হয়েছে"), LT("Undo", "ফিরিয়ে আনুন"), () => { l.items = before; touchList(l); renderLists(); }); }
      else if (act === "share") { lstShare = !lstShare; renderLists(); }
      else if (act === "share-via") shareListVia(l, b.dataset.how);
      else if (act === "del-list") {
        const idx = lists().indexOf(l); if (idx < 0) return;
        lists().splice(idx, 1); save(); closeList();
        toast(LT("List deleted", "লিস্ট মুছে গেছে"), LT("Undo", "ফিরিয়ে আনুন"), () => { lists().splice(Math.min(idx, lists().length), 0, l); save(); openList(l.id); });
      }
    });
    wrap.addEventListener("keydown", (e) => {
      const l = settings.listOpen ? findList(settings.listOpen) : null; if (!l) return;
      if (e.target.id === "lAdd" && e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        const v = e.target.value; if (!v.trim()) return;
        if (addListItems(l, v)) { lstFocusAdd = true; renderLists(); }
      } else if (e.target.id === "lName" && e.key === "Enter") { e.preventDefault(); e.target.blur(); lstFocusAdd = true; renderLists(); }
      else if (e.target.id === "lBudget" && e.key === "Enter") { e.preventDefault(); l.budget = numOr0(lstNum(e.target.value)); lstBudgetEdit = false; touchList(l); renderLists(); }
      else if (e.target.closest(".x-ledit")) {
        if (e.key === "Enter") { e.preventDefault(); saveItemEdit(l, e.target.closest("li")); }
        else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); lstEdit = ""; renderLists(); }
      }
    });
    wrap.addEventListener("paste", (e) => {
      if (e.target.id !== "lAdd") return;
      const l = settings.listOpen ? findList(settings.listOpen) : null; if (!l) return;
      const txt = (e.clipboardData && e.clipboardData.getData("text")) || "";
      if (!/\n/.test(txt.trim())) return;
      e.preventDefault();
      const n = addListItems(l, (e.target.value ? e.target.value + "\n" : "") + txt);
      if (n) { lstFocusAdd = true; renderLists(); toast(LT(n + " items added", lnum(n) + "টি আইটেম যোগ হয়েছে")); }
    });
    wrap.addEventListener("change", (e) => {
      const l = settings.listOpen ? findList(settings.listOpen) : null; if (!l) return;
      if (e.target.id === "lName") { const v = e.target.value.trim().slice(0, 80); if (v && v !== l.name) { l.name = v; touchList(l); } else if (!v) e.target.value = l.name; }
    });
    wrap.addEventListener("toggle", (e) => { if (e.target.classList && e.target.classList.contains("x-lbought")) { settings.listBoughtOpen = e.target.open; saveSettings(); } }, true);
  })();
  lstReady = true;
  if (tab === "lists") renderLists();

  /* ================= v12 Help & guide ================= */
  // One sheet, one collapsible section per area. Written in both languages here (not via the BN dictionary),
  // so the sheet carries data-noi18n. Opens on the section for the screen you're on.
  const HELP = [
    { k: "start", icon: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z",
      en: ["Getting started", "<p>BirdsVee keeps your tasks, notes, payments and shopping lists on this phone. It works without internet.</p><ul><li><b>Bottom bar:</b> Tasks, Notes, Reminders, Lists.</li><li><b>Round + button:</b> adds something on whatever screen you're on.</li><li><b>Magnifier:</b> searches everything at once.</li><li><b>Gear:</b> Settings, language (English · বাংলা), theme, backup and App Lock.</li></ul>"],
      bn: ["শুরু করুন", "<p>BirdsVee আপনার কাজ, নোট, পেমেন্ট আর বাজারের লিস্ট এই ফোনেই রাখে। ইন্টারনেট ছাড়াও চলে।</p><ul><li><b>নিচের বার:</b> কাজ, নোট, রিমাইন্ডার, লিস্ট।</li><li><b>গোল + বাটন:</b> যে স্ক্রিনে আছেন সেখানেই নতুন কিছু যোগ করে।</li><li><b>ম্যাগনিফায়ার:</b> সবকিছু একসাথে খোঁজে।</li><li><b>গিয়ার:</b> সেটিংস, ভাষা (English · বাংলা), থিম, ব্যাকআপ আর অ্যাপ লক।</li></ul>"] },
    { k: "tasks", icon: "M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9",
      en: ["Tasks", "<p>Type the way you talk. BirdsVee picks out the date, time, category and priority.</p><p class='x-help__ex'>Call Abba tomorrow 5pm #family !</p><ul><li><b>When:</b> today, tomorrow, kal, porshu, friday, 15 tarikh, 20/10, in 3 days, next week</li><li><b>Time:</b> 5pm, 17:30, bikel 5ta, tonight</li><li><b>Repeat:</b> daily, every friday, monthly</li><li><b>Category:</b> #work #family #health #fin</li><li><b>Priority:</b> ! high, !! urgent, !!! urgent + Top 3</li><li><b>Project:</b> +ProjectName</li></ul><ul><li><b>Swipe right</b> to finish, <b>swipe left</b> to delete. Undo is in the bar that pops up.</li><li><b>Tap a task</b> to add steps, notes, a reminder or a repeat. Paste a list into <b>Add a step</b> to add many at once.</li><li><b>Steps in one line:</b> <span class='x-help__ex'>Office move: pack, label boxes, call the van</span></li><li>Tap the <b>2/5</b> chip on a task to tick its steps right there.</li><li><b>⭐ Top 3</b> keeps today's most important three on top.</li><li>Today, Upcoming, All and Plan sit at the top of Tasks.</li></ul>"],
      bn: ["কাজ", "<p>যেভাবে বলেন সেভাবেই লিখুন। BirdsVee নিজেই তারিখ, সময়, বিভাগ আর অগ্রাধিকার বুঝে নেয়।</p><p class='x-help__ex'>আব্বাকে ফোন কাল বিকাল ৫টা #family !</p><ul><li><b>কবে:</b> আজ, কাল, পরশু, শুক্রবার, ১৫ তারিখ, 20/10, in 3 days, next week</li><li><b>সময়:</b> 5pm, 17:30, বিকাল ৫টা, tonight</li><li><b>পুনরাবৃত্তি:</b> daily, every friday, monthly</li><li><b>বিভাগ:</b> #work #family #health #fin</li><li><b>অগ্রাধিকার:</b> ! উচ্চ, !! জরুরি, !!! জরুরি + সেরা ৩</li><li><b>প্রজেক্ট:</b> +ProjectName</li></ul><ul><li><b>ডানে টানুন</b> শেষ করতে, <b>বামে টানুন</b> মুছতে। ভুল হলে নিচের বারে “ফেরান” চাপুন।</li><li><b>কাজে ট্যাপ করুন</b> ধাপ, নোট, রিমাইন্ডার বা পুনরাবৃত্তি যোগ করতে। <b>ধাপ যোগ</b> ঘরে লিস্ট পেস্ট করলে একসাথে অনেক ধাপ যোগ হয়।</li><li><b>এক লাইনে ধাপ:</b> <span class='x-help__ex'>অফিস বদল: প্যাকিং, বক্সে লেবেল, ভ্যান ডাকা</span></li><li>কাজের <b>২/৫</b> চিপে ট্যাপ করলে সেখানেই ধাপে টিক দেওয়া যায়।</li><li><b>⭐ সেরা ৩</b> আজকের সবচেয়ে জরুরি তিনটি কাজ উপরে রাখে।</li><li>কাজ বিভাগের উপরে আজ, আসন্ন, সব আর পরিকল্পনা।</li></ul>"] },
    { k: "plan", icon: "M4 6h16M4 12h16M4 18h10",
      en: ["Plan & goals", "<ul><li><b>Planner:</b> plan a day, week, month or year. Timed tasks fill the schedule on their own.</li><li><b>Goals:</b> set a target, track progress, link tasks to it.</li><li><b>Projects:</b> group tasks for one piece of work.</li><li><b>Shut down the day</b> (evening): roll unfinished tasks to tomorrow and pick tomorrow's Top 3.</li><li><b>Weekly review:</b> look back at wins and set next week's focus.</li></ul>"],
      bn: ["পরিকল্পনা ও লক্ষ্য", "<ul><li><b>প্ল্যানার:</b> দিন, সপ্তাহ, মাস বা বছরের পরিকল্পনা। সময় দেওয়া কাজ নিজেই শিডিউলতে বসে।</li><li><b>লক্ষ্য:</b> লক্ষ্যমাত্রা দিন, অগ্রগতি দেখুন, কাজ জুড়ে দিন।</li><li><b>প্রজেক্ট:</b> একটি কাজের সব ধাপ এক জায়গায়।</li><li><b>দিন শেষ করুন</b> (সন্ধ্যায়): বাকি কাজ কালকে সরান, কালকের সেরা ৩ বাছুন।</li><li><b>সাপ্তাহিক পর্যালোচনা:</b> সপ্তাহের অর্জন দেখুন, আগামী সপ্তাহের ফোকাস ঠিক করুন।</li></ul>"] },
    { k: "notes", icon: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h5",
      en: ["Notes", "<ul><li>The first line becomes the title.</li><li>Start a line with <b>- [ ]</b> to make a tick-box checklist.</li><li>Add or paste photos, pick a colour, add a #label, pin the important ones.</li><li>Templates: checklist, meeting, daily reflection.</li><li>Archived and deleted notes stay in Settings → Archive / Trash until you empty them.</li></ul>"],
      bn: ["নোট", "<ul><li>প্রথম লাইন শিরোনাম হয়।</li><li>লাইনের শুরুতে <b>- [ ]</b> দিলে টিক দেওয়ার চেকলিস্ট হয়।</li><li>ছবি যোগ বা পেস্ট করুন, রং বাছুন, #লেবেল দিন, জরুরিগুলো পিন করুন।</li><li>টেমপ্লেট: চেকলিস্ট, মিটিং, দৈনিক ভাবনা।</li><li>আর্কাইভ ও মুছে ফেলা নোট সেটিংস → আর্কাইভ / ট্র্যাশে থাকে, যতক্ষণ না খালি করেন।</li></ul>"] },
    { k: "reminders", icon: "M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
      en: ["Reminders & payments", "<ul><li><b>+ New payment</b> for rent, internet, card bills, school fees. Set how it repeats and how many days before to remind you.</li><li>Tap <b>Mark paid</b> and the next due date moves forward by itself.</li><li>Tasks with a time show up here too, with their reminder.</li><li>Prayer times for Dhaka can show on Today (Settings).</li><li>BirdsVee alerts you while it's open. For a reminder when it's closed, use <b>Add to Google Calendar</b> on the task or payment.</li></ul>"],
      bn: ["রিমাইন্ডার ও পেমেন্ট", "<ul><li><b>+ নতুন পেমেন্ট</b> দিয়ে বাসা ভাড়া, ইন্টারনেট, কার্ডের বিল, স্কুলের বেতন যোগ করুন। কত দিন পরপর আর কত দিন আগে মনে করাবে ঠিক করুন।</li><li><b>পরিশোধ</b> চাপলে পরের তারিখ নিজেই এগিয়ে যায়।</li><li>সময় দেওয়া কাজও রিমাইন্ডারসহ এখানে দেখায়।</li><li>ঢাকার নামাজের সময় আজ-এ দেখাতে পারেন (সেটিংস)।</li><li>BirdsVee খোলা থাকলে সতর্ক করে। বন্ধ থাকলেও মনে করাতে কাজ বা পেমেন্টে <b>গুগল ক্যালেন্ডারে যোগ</b> চাপুন।</li></ul>"] },
    { k: "lists", icon: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
      en: ["Lists", "<p>Shopping and buying lists, with prices if you want them.</p><p class='x-help__ex'>Rice 5 kg @ 80<br>Eggs x12 ৳12<br>Milk</p><ul><li><b>@ 80</b> or <b>৳80</b> is the price for one; BirdsVee multiplies it by the quantity.</li><li>Any unit works: <b>5 kg</b>, <b>দেড় কেজি</b>, <b>2x500g</b>, <b>5 Nos.</b>, <b>৫টা</b>, <b>1/2 ltr</b>, <b>qty 2 cyl</b>.</li><li><b>80/kg</b> is a price per unit; <b>total 400</b> or <b>মোট ৪০০</b> is the whole line.</li><li>Paste several lines, or rows straight from Excel or a CSV (Item, Qty, UoM, Rate, Amount), to add them all.</li><li>Give a list a <b>budget</b> to see what's left, or when you go over.</li><li><b>Tick</b> an item when you buy it; it moves to Bought.</li><li><b>Share</b> sends the list to WhatsApp, Messenger, Telegram, SMS or email.</li></ul>"],
      bn: ["লিস্ট", "<p>বাজার আর কেনাকাটার লিস্ট, চাইলে দামসহ।</p><p class='x-help__ex'>চাল ৫ কেজি @ ৮০<br>ডিম x12 ৳12<br>দুধ</p><ul><li><b>@ ৮০</b> বা <b>৳৮০</b> হলো একটির দাম; BirdsVee পরিমাণ দিয়ে গুণ করে নেয়।</li><li>যেকোনো একক চলে: <b>৫ কেজি</b>, <b>দেড় কেজি</b>, <b>২ হালি</b>, <b>৫টা</b>, <b>2x500g</b>, <b>5 Nos.</b>।</li><li><b>৮০/কেজি</b> হলো এককের দাম; <b>মোট ৪০০</b> হলো পুরো লাইনের দাম।</li><li>একসাথে অনেক লাইন, বা Excel/CSV-র সারি (আইটেম, পরিমাণ, একক, দর, মোট) পেস্ট করলে সব যোগ হয়।</li><li>লিস্টে <b>বাজেট</b> দিলে কত বাকি বা কত বেশি হলো দেখায়।</li><li>কেনা হলে <b>টিক</b> দিন; জিনিসটা “কেনা হয়েছে”-তে চলে যায়।</li><li><b>শেয়ার</b> দিয়ে হোয়াটসঅ্যাপ, মেসেঞ্জার, টেলিগ্রাম, এসএমএস বা ইমেইলে পাঠান।</li></ul>"] },
    { k: "data", icon: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
      en: ["Backup & privacy", "<ul><li>Everything is stored only on this device. Nobody else can see it.</li><li><b>Settings → Backup → Export .json</b> saves a copy. Do it now and then, and before changing phones.</li><li><b>Import file</b> brings a backup back (replace, or merge and keep the newer copy).</li><li><b>App Lock</b> asks for a PIN or fingerprint when BirdsVee opens.</li></ul>"],
      bn: ["ব্যাকআপ ও গোপনীয়তা", "<ul><li>সবকিছু শুধু এই ডিভাইসে থাকে। আর কেউ দেখতে পায় না।</li><li><b>সেটিংস → ব্যাকআপ → এক্সপোর্ট .json</b> একটি কপি রাখে। মাঝে মাঝে আর ফোন বদলানোর আগে অবশ্যই নিন।</li><li><b>ফাইল ইমপোর্ট</b> দিয়ে ব্যাকআপ ফেরত আনুন (সব বদলে, বা মিলিয়ে নতুনগুলো রেখে)।</li><li><b>অ্যাপ লক</b> চালু করলে BirdsVee খুলতে পিন বা ফিঙ্গারপ্রিন্ট লাগে।</li></ul>"] },
    { k: "install", icon: "M12 3v12M7 10l5 5 5-5M5 21h14",
      en: ["Install & updates", "<ul><li>In Chrome, tap ⋮ → <b>Add to Home screen</b> (iPhone: Share → Add to Home Screen). BirdsVee then opens full screen.</li><li>It works offline once it has loaded one time.</li><li>New version not showing? Close BirdsVee fully and open it again.</li></ul>"],
      bn: ["ইনস্টল ও আপডেট", "<ul><li>ক্রোমে ⋮ → <b>হোম স্ক্রিনে যোগ</b> চাপুন (আইফোনে: শেয়ার → Add to Home Screen)। তারপর BirdsVee পুরো স্ক্রিনে খোলে।</li><li>একবার লোড হলে ইন্টারনেট ছাড়াও চলে।</li><li>নতুন ভার্সন দেখাচ্ছে না? BirdsVee পুরো বন্ধ করে আবার খুলুন।</li></ul>"] },
  ];
  const HELP_FOR_TAB = { today: "tasks", upcoming: "tasks", tasks: "tasks", plan: "plan", notes: "notes", reminders: "reminders", lists: "lists" };
  function renderHelp(openKey) {
    const bn = settings.lang === "bn", L = (e, b) => (bn ? b : e);
    $("helpH").textContent = L("Help & guide", "সাহায্য ও গাইড");
    $("helpIntro").textContent = L("Tap a topic to see how it works.", "কোনো বিষয়ে ট্যাপ করে দেখুন কীভাবে কাজ করে।");
    $("helpClose").textContent = L("Close", "বন্ধ");
    $("helpKeys").textContent = L("Keyboard shortcuts", "কিবোর্ড শর্টকাট");
    $("helpPrivacy").textContent = L("Privacy", "গোপনীয়তা"); $("helpTerms").textContent = L("Terms", "শর্তাবলি"); $("helpDelAcct").textContent = L("Delete account", "অ্যাকাউন্ট মুছুন"); // F04
    $("helpList").innerHTML = HELP.map((h) => {
      const t = bn ? h.bn : h.en;
      return '<details class="x-help__sec" data-k="' + h.k + '"' + (h.k === openKey ? " open" : "") + '><summary><span class="x-help__ic"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + h.icon + '" /></svg></span><b>' + t[0] + '</b><svg class="i chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></summary><div class="x-help__body">' + t[1] + "</div></details>";
    }).join("");
    $("helpSheet").setAttribute("lang", bn ? "bn" : "en");
  }
  function openHelp(key) {
    if (overlays.indexOf($("settings")) > -1) closeOverlay($("settings"), false);
    renderHelp(key || HELP_FOR_TAB[tab] || "start");
    openOverlay($("helpSheet"), $("helpClose"));
    const o = $("helpList").querySelector("details[open]");
    if (o && HELP.findIndex((h) => h.k === o.dataset.k) > 1) setTimeout(() => { try { o.scrollIntoView({ block: "start" }); } catch (e) {} }, 60);
  }
  $("helpClose").onclick = () => closeOverlay($("helpSheet"), false);
  $("helpKeys").onclick = () => { closeOverlay($("helpSheet"), false); openOverlay($("kbSheet"), $("kbClose")); };
  $$(".js-help").forEach((b) => { b.onclick = () => openHelp(); });
  // One topic open at a time keeps the sheet short.
  $("helpList").addEventListener("toggle", (e) => { const d = e.target; if (d.open) $$("#helpList details[open]").forEach((x) => { if (x !== d) x.open = false; }); }, true);

  /* ================= v14 Morning brief ================= */
  // Once a day, the first time BirdsVee is open after the brief time (Dhaka, default 8:00 am, until 2 pm), a sheet sums up
  // the day: Top 3, timed tasks, what else is due, overdue, payments due, open shopping lists, next prayer.
  // If BirdsVee is running in the background at that minute and notifications are allowed, a notification goes out too.
  // When BirdsVee is closed nothing can run, so Settings offers a repeating calendar reminder that opens the brief.
  const BRIEF_TIMES = ["off", "06:00", "07:00", "08:00", "09:00", "10:00"];
  if (BRIEF_TIMES.indexOf(settings.brief) < 0) settings.brief = "08:00";
  const BRIEF_UNTIL = "14:00";
  function briefData(now) {
    const T = iso(now), open = openToday(T);
    const focus = pinFirst(sortGroup("today", openFocus()));
    const timed = open.filter((t) => t.due === T && t.time).sort((a, b) => a.time.localeCompare(b.time));
    const over = open.filter((t) => t.due < T && !t.focus);
    const rest = open.filter((t) => t.due === T && !t.time && !t.focus);
    const bills = (state.bills || []).filter((b) => { const st = billStatus(b, T); return st === "overdue" || st === "soon"; }).sort((a, b) => a.due.localeCompare(b.due));
    const shop = lists().map((l) => ({ l, n: l.items.filter((i) => !i.done).length })).filter((x) => x.n);
    return { T, focus, timed, over, rest, bills, shop, total: open.length };
  }
  function briefSummary(d, bn) {
    const N = (n) => (bn ? bnDigits(String(n)) : String(n)), parts = [];
    if (bn) {
      parts.push(d.total ? "আজ " + N(d.total) + "টি কাজ" : "আজ কোনো কাজ নেই");
      if (d.over.length) parts.push(N(d.over.length) + "টি সময় পার হয়েছে");
      if (d.bills.length) parts.push(N(d.bills.length) + "টি পেমেন্ট");
    } else {
      parts.push(d.total ? d.total + (d.total === 1 ? " task today" : " tasks today") : "Nothing due today");
      if (d.over.length) parts.push(d.over.length + " overdue");
      if (d.bills.length) parts.push(d.bills.length + (d.bills.length === 1 ? " payment due" : " payments due"));
    }
    return parts.join(" · ");
  }
  function renderBrief() {
    const now = clock(), d = briefData(now), bn = settings.lang === "bn", L = (e, b) => (bn ? b : e);
    const N = (n) => (bn ? bnDigits(String(n)) : String(n));
    const tm = (hm) => (bn ? ((t) => { const m = /(\d+):(\d+)\s*(am|pm)/.exec(t); if (!m) return bnDigits(t); const h = +m[1], H = m[3] === "pm" ? (h % 12) + 12 : h % 12; return (H < 4 ? "রাত" : H < 6 ? "ভোর" : H < 12 ? "সকাল" : H < 15 ? "দুপুর" : H < 17 ? "বিকাল" : H < 20 ? "সন্ধ্যা" : "রাত") + " " + bnDigits(h + ":" + m[2]); })(fmtTime(hm)) : fmtTime(hm));
    const h = hijri(now);
    $("briefH").textContent = L("Morning brief", "সকালের ব্রিফ");
    $("briefDate").textContent = now.toLocaleDateString(DLOC(), { weekday: "long", day: "numeric", month: "long" }) + (h ? " · " + h : "");
    $("briefSum").textContent = briefSummary(d, bn);
    const row = (t, extra) => '<li><button class="x-brow" type="button" data-id="' + esc(t.id) + '"><span class="x-brow__t">' + esc(t.title) + "</span>" + (extra ? '<small>' + extra + "</small>" : "") + "</button></li>";
    const sec = (icon, title, inner, act) => '<section class="x-bsec"><h3><span class="x-deen__ic" aria-hidden="true">' + icon + "</span>" + title + (act || "") + "</h3>" + inner + "</section>";
    const steps = (t) => (t.subs.length ? N(t.subs.filter((s) => s.done).length) + "/" + N(t.subs.length) + L(" steps", " ধাপ") : "");
    let html = "";
    html += sec("⭐", L("Top 3", "সেরা ৩"), d.focus.length ? '<ul class="x-blist">' + d.focus.map((t) => row(t, [t.time ? tm(t.time) : "", steps(t)].filter(Boolean).join(" · "))).join("") + "</ul>"
      : '<p class="x-bempty">' + L("No Top 3 yet. Star up to three tasks that matter most today.", "এখনো সেরা ৩ নেই। আজকের সবচেয়ে জরুরি তিনটি কাজে ☆ দিন।") + "</p>");
    if (d.timed.length) html += sec("🕐", L("Schedule", "শিডিউল"), '<ul class="x-blist">' + d.timed.filter((t) => !t.focus).map((t) => row(t, tm(t.time))).join("") + "</ul>");
    if (d.rest.length) html += sec("📋", L("Also due today", "আজ আরও যা আছে"), '<ul class="x-blist">' + d.rest.slice(0, 5).map((t) => row(t, steps(t))).join("") + "</ul>" +
      (d.rest.length > 5 ? '<p class="x-bmore">' + L("and " + (d.rest.length - 5) + " more", "আরও " + N(d.rest.length - 5) + "টি") + "</p>" : ""));
    if (d.over.length) html += sec("⚠️", L("Overdue", "সময় পার হয়ে গেছে") + " · " + N(d.over.length), '<ul class="x-blist">' + d.over.slice(0, 3).map((t) => row(t, esc(fmtDue(t.due, d.T)))).join("") + "</ul>",
      '<button class="x-blink" type="button" id="briefMove">' + L("Move all to today", "সব আজকে আনুন") + "</button>");
    if (d.bills.length) html += sec("💳", L("Payments", "পেমেন্ট"), '<ul class="x-blist">' + d.bills.slice(0, 4).map((b) => '<li><button class="x-brow" type="button" data-bill="1"><span class="x-brow__t">' + esc(b.name) + " " + esc(fmtMoney(b.amount, b.cur)) + "</span><small>" +
      (billStatus(b, d.T) === "overdue" ? L("overdue", "সময় পার হয়েছে") : L("due " + relDays(b.due, d.T), relDays(b.due, d.T) === "today" ? "আজ দিতে হবে" : relDays(b.due, d.T) === "tomorrow" ? "কাল দিতে হবে" : bnDigits(String(daysBetween(d.T, b.due))) + " দিন পরে")) + "</small></button></li>").join("") + "</ul>");
    if (d.shop.length) html += sec("🛒", L("Lists", "লিস্ট"), '<ul class="x-blist">' + d.shop.slice(0, 3).map((x) => '<li><button class="x-brow" type="button" data-list="1"><span class="x-brow__t">' + esc(x.l.name) + "</span><small>" + L(x.n + " to buy", N(x.n) + "টি কেনা বাকি") + "</small></button></li>").join("") + "</ul>");
    if (settings.prayer) { try { const np = nextPrayer(now); html += '<p class="x-bprayer"><span class="x-deen__ic" aria-hidden="true">🕌</span> ' + L("Next: " + np.name + " " + fmtTime(np.time), "পরের নামাজ: " + (BN[np.name] || np.name) + " " + tm(np.time)) + "</p>"; } catch (e) {} }
    if (!d.total && !d.bills.length) html += '<p class="x-bempty">' + L("A clear day. Add what matters with the + button.", "দিনটা ফাঁকা। + বাটনে জরুরি কাজ যোগ করুন।") + "</p>";
    $("briefBody").innerHTML = html;
    $("briefGo").textContent = L("Start my day", "দিন শুরু করি");
  }
  function openBrief(auto) {
    if (overlays.indexOf($("settings")) > -1) closeOverlay($("settings"), false);
    renderBrief();
    settings.briefSeen = todayIso(); saveSettings();
    openOverlay($("briefSheet"), $("briefGo"));
    if (auto) vibrate(8);
  }
  function briefHM() { const dn = dhakaNow(clock()); return pad(dn.getHours()) + ":" + pad(dn.getMinutes()); }
  function maybeBrief() {
    if (settings.brief === "off") return;
    const hm = briefHM(), T = todayIso();
    if (hm < settings.brief || hm >= BRIEF_UNTIL) return;
    if (document.visibilityState !== "visible") {
      // running in the background at brief time: one notification (tap opens BirdsVee, which then shows the brief)
      if (settings.briefNoted !== T && "Notification" in window && Notification.permission === "granted") {
        settings.briefNoted = T; saveSettings();
        const d = briefData(clock()), bn = settings.lang === "bn";
        const title = bn ? "সকালের ব্রিফ" : "Morning brief", opts = { body: briefSummary(d, bn), tag: "fikro-brief", icon: "icons/icon-192-bv.png", badge: "icons/favicon-32-bv.png", data: { url: "/?action=brief" } };
        try { navigator.serviceWorker.getRegistration().then((reg) => { if (reg && reg.showNotification) reg.showNotification(title, opts); else new Notification(title, opts); }, () => {}); } catch (e) { try { new Notification(title, opts); } catch (er) {} }
      }
      return;
    }
    if (settings.briefSeen === T || overlays.length || !$("lockScreen").hidden) return;
    openBrief(true);
  }
  function briefCalStart() {
    const T = todayIso(), t = settings.brief === "off" ? "08:00" : settings.brief;
    return dhakaToUtc(briefHM() < t ? T : addDays(T, 1), t);
  }
  function briefIcs() {
    const s = briefCalStart(), e = new Date(s.getTime() + 10 * 60000), url = location.origin + "/?action=brief";
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BirdsVee//Brief//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
      "UID:fikro-morning-brief@fikro", "DTSTAMP:" + utcStamp(new Date()), "DTSTART:" + utcStamp(s), "DTEND:" + utcStamp(e), "RRULE:FREQ=DAILY",
      "SUMMARY:" + icsText("BirdsVee · Morning brief"), "DESCRIPTION:" + icsText("Open your day: " + url), "URL:" + url,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsText("BirdsVee · Morning brief"), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"];
    return L.map(icsFold).join("\r\n") + "\r\n";
  }
  function briefGcalUrl() {
    const s = briefCalStart(), e = new Date(s.getTime() + 10 * 60000), url = location.origin + "/?action=brief";
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("BirdsVee · Morning brief") + "&dates=" + utcStamp(s) + "/" + utcStamp(e) +
      "&details=" + encodeURIComponent("Open your day: " + url) + "&ctz=" + APP_TZ + "&recur=" + encodeURIComponent("RRULE:FREQ=DAILY");
  }
  $("briefGo").onclick = () => closeOverlay($("briefSheet"), false);
  $("briefBody").addEventListener("click", (e) => {
    if (e.target.closest("#briefMove")) {
      const T = todayIso(), moved = state.tasks.filter((t) => !t.done && t.due && t.due < T && !t.focus);
      moved.forEach((t) => { t.due = T; }); save(); renderAll(); renderBrief();
      toast(settings.lang === "bn" ? bnDigits(String(moved.length)) + "টি কাজ আজকে আনা হলো" : moved.length + (moved.length === 1 ? " task" : " tasks") + " moved to today");
      return;
    }
    const b = e.target.closest(".x-brow"); if (!b) return;
    closeOverlay($("briefSheet"), false);
    if (b.dataset.id) { const t = findTask(b.dataset.id); if (t) setTimeout(() => openTaskSheet(t), 60); }
    else if (b.dataset.bill) showTab("reminders");
    else if (b.dataset.list) showTab("lists");
  });
  $$(".js-brief").forEach((b) => { b.onclick = () => openBrief(); });
  $("sBrief").value = settings.brief;
  $("sBrief").onchange = function () {
    settings.brief = BRIEF_TIMES.indexOf(this.value) > -1 ? this.value : "08:00"; saveSettings();
    if (settings.brief !== "off") askNotifPermission(true);
  };
  $("sBriefOpen").onclick = () => openBrief();
  $("sBriefCal").onclick = () => {
    const blob = new Blob([briefIcs()], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "birdsvee-morning-brief.ics";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(settings.lang === "bn" ? "ক্যালেন্ডার ফাইল ডাউনলোড হয়েছে। খুললেই প্রতিদিনের রিমাইন্ডার যোগ হবে।" : "Calendar file downloaded. Open it to add the daily reminder.");
  };
  $("sBriefGcal").addEventListener("click", function () { this.href = briefGcalUrl(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") setTimeout(maybeBrief, 400); });
  setInterval(maybeBrief, 60000);
  setTimeout(() => {
    if (new URLSearchParams(location.search).get("action") === "brief" && $("lockScreen").hidden) openBrief(); else maybeBrief();
  }, 900);
  HELP.splice(2, 0, { k: "brief", icon: "M12 4V2M12 22v-2M4.9 4.9 3.5 3.5M20.5 20.5l-1.4-1.4M4 12H2M22 12h-2M4.9 19.1l-1.4 1.4M20.5 3.5l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z",
    en: ["Morning brief", "<p>Once a day, the first time you open BirdsVee after your brief time, you get a short summary of the day: Top 3, timed tasks, what else is due, overdue tasks, payments and shopping lists.</p><ul><li><b>Change the time or turn it off:</b> Settings → Tasks &amp; Deen → Morning brief.</li><li><b>Open it any time:</b> the ☀ button on Today, or press <b>B</b>.</li><li><b>Reminder when BirdsVee is closed:</b> Settings → Add daily reminder to calendar. Its alert opens the brief.</li><li>Tap a task in the brief to edit it. <b>Move all to today</b> brings overdue tasks forward.</li></ul>"],
    bn: ["সকালের ব্রিফ", "<p>প্রতিদিন ব্রিফের সময়ের পরে প্রথমবার BirdsVee খুললে দিনের ছোট সারাংশ পাবেন: সেরা ৩, সময় দেওয়া কাজ, আজ আর যা আছে, বাকি পড়া কাজ, পেমেন্ট আর বাজারের লিস্ট।</p><ul><li><b>সময় বদলাতে বা বন্ধ করতে:</b> সেটিংস → কাজ ও দ্বীন → সকালের ব্রিফ।</li><li><b>যেকোনো সময় খুলুন:</b> আজ স্ক্রিনের ☀ বাটন, বা <b>B</b> চাপুন।</li><li><b>BirdsVee বন্ধ থাকলেও মনে করাতে:</b> সেটিংস → ক্যালেন্ডারে প্রতিদিনের রিমাইন্ডার যোগ করুন। অ্যালার্টয় ট্যাপ করলে ব্রিফ খুলবে।</li><li>ব্রিফে কোনো কাজে ট্যাপ করলে এডিট করা যায়। <b>সব আজকে আনুন</b> বাকি কাজগুলো আজকে নিয়ে আসে।</li></ul>"] });

  // one source of truth for the version; it is shown only at the bottom of Settings (.js-verfull), as small muted text.
  // APP_VERSION is the user-facing semver (1.0.0 at launch); APP_BUILD is the internal counter (continues after 14.14) and the
  // only number code may compare. sw.js CACHE = "fikro-b" + APP_BUILD.
  const APP_VERSION = "1.0.0-beta", APP_BUILD = 17, APP_BUILT = "2026-11-03";
  const BN_MON = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
  const paintVer = () => $$(".js-verfull").forEach((e) => { const bn = settings.lang === "bn", d = new Date(APP_BUILT + "T12:00:00"); e.textContent = bn ? "BirdsVee " + bnDigits(APP_VERSION).replace("beta", "বিটা") + " (বিল্ড " + bnDigits(String(APP_BUILD)) + ") · আপডেট " + bnDigits(d.getDate() + " ") + BN_MON[d.getMonth()] + " " + bnDigits(String(d.getFullYear())) : "BirdsVee " + APP_VERSION + " (build " + APP_BUILD + ") · updated " + d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); });
  paintVer();
  function doneGroups() {
    const T = todayIso(), Y = addDays(T, -1), W = addDays(T, -6), g = { today: [], yesterday: [], week: [], older: [] };
    state.tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).forEach((t) => {
      const d = t.doneAt ? iso(new Date(t.doneAt)) : "";
      (d === T ? g.today : d === Y ? g.yesterday : d && d >= W ? g.week : g.older).push(t);
    });
    return g;
  }
  function renderDone() {
    const bn = settings.lang === "bn", L = (e, b) => (bn ? b : e), N = (n) => (bn ? bnDigits(String(n)) : String(n));
    const g = doneGroups(), all = g.today.length + g.yesterday.length + g.week.length + g.older.length;
    $("doneH").textContent = L("Completed", "সম্পন্ন");
    $("doneSum").textContent = all ? L(all + (all === 1 ? " task done" : " tasks done") + (g.today.length ? ", " + g.today.length + " today" : ""), N(all) + "টি কাজ শেষ" + (g.today.length ? ", আজ " + N(g.today.length) + "টি" : "")) : L("Nothing completed yet.", "এখনো কোনো কাজ শেষ হয়নি।");
    const row = (t) => '<li class="x-drow"><span class="x-drow__t">' + esc(t.title) + '</span><button class="x-blink" type="button" data-undo="' + esc(t.id) + '">' + L("Undo", "আনডু") + '</button><button class="x-blink x-drow__del" type="button" data-del="' + esc(t.id) + '" aria-label="' + L("Delete", "ডিলিট") + '">×</button></li>';
    const sec = (title, list) => list.length ? '<section class="x-bsec"><h3>' + title + " · " + N(list.length) + '</h3><ul class="x-blist">' + list.map(row).join("") + "</ul></section>" : "";
    $("doneBody").innerHTML = sec(L("Today", "আজ"), g.today) + sec(L("Yesterday", "গতকাল"), g.yesterday) + sec(L("This week", "এই সপ্তাহ"), g.week) + sec(L("Older", "আগের"), g.older);
    $("doneClear").hidden = !all; $("doneClear").textContent = L("Clear all", "সব মুছুন"); $("doneClose").textContent = L("Close", "বন্ধ");
  }
  function openDone() { renderDone(); openOverlay($("doneSheet"), $("doneClose")); }
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".js-done, #doneSheet [data-undo], #doneSheet [data-del], #doneClear, #doneClose");
    if (!b) return;
    if (b.classList.contains("js-done")) return openDone();
    if (b.id === "doneClose") return closeOverlay($("doneSheet"));
    if (b.id === "doneClear") {
      if (!confirm(settings.lang === "bn" ? "সব সম্পন্ন কাজ মুছে ফেলবেন?" : "Delete all completed tasks?")) return;
      state.tasks = state.tasks.filter((t) => !t.done); save(); renderAll(); renderDone(); return;
    }
    const id = b.getAttribute("data-undo") || b.getAttribute("data-del"), t = state.tasks.find((x) => x.id === id);
    if (!t) return;
    if (b.hasAttribute("data-undo")) setDone(t, false); else state.tasks = state.tasks.filter((x) => x !== t);
    save(); renderAll(); renderDone();
  });
  /* ================= v14.12 Desktop shell (>= 1024px): sidebar + right overview panel =================
     The sidebar only forwards clicks to the existing tab bar / sub-view buttons / FAB, so behaviour lives in one place.
     Both asides are display:none below 1024px (the right panel below 1280px) and are not rendered then. */
  const deskState = { mo: "" }; // month shown in the calendar (YYYY-MM), "" = current
  const deskWide = () => { const m = mq("(min-width: 1280px)"); return !!(m && m.matches); };
  const deskOn = () => { const m = mq("(min-width: 1024px)"); return !!(m && m.matches); };
  function deskNewLabel() {
    return tab === "notes" ? "New note" : tab === "reminders" ? "New payment" : tab === "lists" ? (settings.listOpen ? "Add item" : "New list") : tab === "plan" && settings.planSeg === "goals" ? "New goal" : tab === "plan" && settings.planSeg === "projects" ? "New project" : "New task";
  }
  function deskSync() {
    const side = $("deskSide"); if (!side) return;
    $$(".x-side__it[data-d]", side).forEach((b) => { if (b.dataset.d === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    const nl = deskNewLabel(), nt = $("deskNewT"); if (nt && (nt.dataset.l !== nl || (settings.lang !== "bn" && nt.textContent !== nl))) { nt.dataset.l = nl; nt.textContent = nl; }
    $$(".x-side__n", side).forEach((i) => {
      const s = $(i.dataset.for === "late" ? "lateBadge" : "billBadge"), n = s ? s.getAttribute("data-n") || "0" : "0";
      if (i.getAttribute("data-n") !== n) i.setAttribute("data-n", n);
      const tx = +n > 0 ? (settings.lang === "bn" ? bnDigits(String(n)) : String(n)) : "";
      if (i.textContent !== tx) i.textContent = tx;
    });
    deskRail();
  }
  function deskRail() {
    const el = $("deskRail"); if (!el || !deskWide()) return;
    const T = todayIso(), now = clock(), bn = settings.lang === "bn", num = (n) => (bn ? bnDigits(String(n)) : String(n));
    const mo = /^\d{4}-\d\d$/.test(deskState.mo) ? deskState.mo : T.slice(0, 7);
    const y = +mo.slice(0, 4), m = +mo.slice(5) - 1, first = new Date(y, m, 1), len = new Date(y, m + 1, 0).getDate();
    const dots = {};
    state.tasks.forEach((t) => { if (!t.done && t.due && t.due.slice(0, 7) === mo) dots[t.due] = 1; });
    state.bills.forEach((b) => { if (!b.paid && b.due && b.due.slice(0, 7) === mo) dots[b.due] = 1; });
    let cal = '<div class="x-cal__h"><button type="button" class="x-cal__nav" data-mo="-1" aria-label="Previous month"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"></path></svg></button><b>' + esc(first.toLocaleDateString(DLOC(), { month: "long", year: "numeric" })) + '</b><button type="button" class="x-cal__nav" data-mo="1" aria-label="Next month"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6l6 6-6 6"></path></svg></button></div><div class="x-cal__g" role="grid">';
    for (let i = 0; i < 7; i++) cal += '<span class="x-cal__w" aria-hidden="true">' + esc(new Date(2023, 0, 1 + i).toLocaleDateString(DLOC(), { weekday: "narrow" })) + "</span>";
    for (let i = 0; i < first.getDay(); i++) cal += "<span></span>";
    for (let d = 1; d <= len; d++) {
      const di = mo + "-" + pad(d);
      cal += '<span class="x-cal__d' + (di === T ? " is-today" : "") + (dots[di] ? " has-dot" : "") + '" role="gridcell"' + (di === T ? ' aria-current="date"' : "") + ">" + num(d) + "</span>";
    }
    cal += "</div>";
    const over = state.tasks.filter((t) => !t.done && t.due && t.due < T).length;
    const td = state.tasks.filter((t) => !t.done && t.due === T).sort((a, b) => (a.time || "99").localeCompare(b.time || "99") || a.order - b.order);
    let ag = '<h2 class="x-rail__h">Today</h2>';
    if (over) ag += '<button type="button" class="x-rail__row x-rail__row--late" data-go="today"><span>Overdue</span><b>' + num(over) + "</b></button>";
    if (!td.length && !over) ag += '<p class="x-rail__empty">Nothing scheduled today</p>';
    ag += td.slice(0, 6).map((t) => '<button type="button" class="x-rail__row" data-open="' + esc(t.id) + '"><span class="x-task__title">' + esc(t.title) + "</span>" + (t.time ? "<small>" + esc(fmtTime(t.time)) + "</small>" : "") + "</button>").join("");
    if (td.length > 6) ag += '<button type="button" class="x-rail__more" data-go="today">See all</button>';
    let pr = "";
    if (settings.prayer) { const np = nextPrayer(now); pr = '<div class="x-rail__pray"><span class="x-deen__ic" aria-hidden="true"><svg viewBox="0 0 24 24" class="x-ic" aria-hidden="true" focusable="false" data-ic="pray"><path d="' + ICON_PATHS.pray + '"></path></svg></span><b>Next: ' + np.name + " " + esc(fmtTime(np.time)) + (np.tomorrow ? " (tomorrow)" : "") + "</b></div>"; }
    const bills = state.bills.filter((b) => { const s = billStatus(b, T); return s === "overdue" || s === "soon"; }).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);
    const bl = bills.length ? '<h2 class="x-rail__h">Payments due</h2>' + bills.map((b) => '<button type="button" class="x-rail__row" data-bill="' + esc(b.id) + '"><span class="x-task__title">' + esc(b.name) + "</span><small>" + esc(relDays(b.due, T)) + "</small></button>").join("") : "";
    const html = '<section class="x-rail__c" aria-label="Calendar">' + cal + '</section><section class="x-rail__c">' + ag + "</section>" + (pr ? '<section class="x-rail__c">' + pr + "</section>" : "") + (bl ? '<section class="x-rail__c">' + bl + "</section>" : "");
    if (el._html === html && !(settings.lang === "bn" && !el._bn)) return;
    el._html = html; el._bn = settings.lang === "bn"; el.innerHTML = html;
  }
  (function () {
    const side = $("deskSide"), rail = $("deskRail"); if (!side || !rail) return;
    // Forward to the controls the app already has (hidden ones still accept click()).
    side.addEventListener("click", (e) => {
      const b = e.target.closest(".x-side__it[data-d], #deskNew"); if (!b) return;
      if (b.id === "deskNew") { $("fab").click(); return; }
      const d = b.dataset.d, c = SUBS.indexOf(d) > -1 ? $("subNav").querySelector('[data-sub="' + d + '"]') : document.querySelector('.x-nav [data-sec="' + d + '"]');
      if (c) c.click();
    });
    rail.addEventListener("click", (e) => {
      const n = e.target.closest("[data-mo]"), o = e.target.closest("[data-open]"), bl = e.target.closest("[data-bill]"), g = e.target.closest("[data-go]");
      if (n) {
        const cur = /^\d{4}-\d\d$/.test(deskState.mo) ? deskState.mo : todayIso().slice(0, 7), d = new Date(+cur.slice(0, 4), +cur.slice(5) - 1 + +n.dataset.mo, 1);
        deskState.mo = d.getFullYear() + "-" + pad(d.getMonth() + 1); deskRail();
        const nb = rail.querySelector('[data-mo="' + n.dataset.mo + '"]'); if (nb) nb.focus();
      } else if (o) { const t = findTask(o.dataset.open); if (t) openTaskSheet(t); }
      else if (bl) { const b = findBill(bl.dataset.bill); if (b) openBillSheet(b); }
      else if (g) showTab(g.dataset.go);
    });
    // Sheets make #app inert; do the same for the shell so focus stays inside the open dialog.
    const app = $("app");
    new MutationObserver(() => {
      const on = app.hasAttribute("inert");
      [side, rail].forEach((x) => { if (on) { x.setAttribute("inert", ""); x.setAttribute("aria-hidden", "true"); } else { x.removeAttribute("inert"); x.removeAttribute("aria-hidden"); } });
      if (!on) deskSync();
    }).observe(app, { attributes: true, attributeFilter: ["inert"] });
    ["lateBadge", "billBadge"].forEach((id) => { if ($(id)) new MutationObserver(deskSync).observe($(id), { attributes: true, attributeFilter: ["data-n"] }); });
    // Data changes come from interaction: refresh shortly after, plus a slow tick for the clock.
    let dt = 0;
    const later = () => { if (dt || !deskOn()) return; dt = setTimeout(() => { dt = 0; try { deskSync(); } catch (er) {} }, 450); };
    ["click", "keyup", "change"].forEach((ev) => document.addEventListener(ev, later, true));
    setInterval(() => { if (deskOn() && !document.hidden) try { deskSync(); } catch (er) {} }, 60000);
    const wm = mq("(min-width: 1280px)"); if (wm && wm.addEventListener) wm.addEventListener("change", () => deskSync());
    // Bangla for the labels added here (only fills gaps; existing phrases win).
    const add = { "New task": "নতুন কাজ", "New note": "নতুন নোট", "New payment": "নতুন পেমেন্ট", "New goal": "নতুন লক্ষ্য", "New project": "নতুন প্রকল্প", "New list": "নতুন লিস্ট", "Add item": "আইটেম যোগ করুন",
      "Main navigation": "প্রধান নেভিগেশন", "Sections": "বিভাগ", "Overview": "সারসংক্ষেপ", "Calendar": "ক্যালেন্ডার", "Previous month": "আগের মাস", "Next month": "পরের মাস", "Payments due": "বকেয়া পেমেন্ট",
      "Nothing scheduled today": "আজ কিছু নির্ধারিত নেই", "See all": "সব দেখুন", "Overdue": "মেয়াদোত্তীর্ণ", "Lists": "লিস্ট", "Reminders": "রিমাইন্ডার", "Notes": "নোট", "Search": "খুঁজুন", "Settings": "সেটিংস" };
    Object.keys(add).forEach((k) => { if (BN[k] == null) BN[k] = add[k]; });
    if (settings.lang === "bn") i18nApply(document.body);
    deskSync();
  })();

  /* ================= v14.11 Cloud sync (Cloudflare D1 via /api/sync, behind Cloudflare Access) =================
     Offline first: BirdsVee always saves on the device. When this copy of BirdsVee is served by its own server
     (the /api/sync endpoint), every change is also sent to the cloud a couple of seconds after saving, and
     the latest copy is pulled on open, on return to the app, when back online and every few minutes.
     Merge: every item (task, note, goal, project, payment, list, archive/trash entry, plan, log count, prefs)
     carries a change time in a small side table (fikro-sync-v1) — item data itself is not changed.
     The newer change wins, item by item; deletions are remembered for 90 days so they don't come back.
     Note images stay on the device in this version (their notes sync; the pictures don't). */
  const SYNC_KEY = "fikro-sync-v1", SYNC_URL = "api/sync", SYNC_PREFS = ["name", "salam", "weekStart", "prayer", "asr", "hijriAdj", "links"];
  const SYNC_COLS = ["tasks", "notes", "goals", "projects", "bills", "lists"], TOMB_DAYS = 90;
  syncApi = (() => {
    const L = (e, b) => (settings.lang === "bn" ? b : e);
    const fnv = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(16).padStart(8, "0"); };
    const blank = () => ({ dev: "d" + Math.random().toString(36).slice(2, 10), enabled: true, base: 0, map: {}, scanned: false, dirty: false, skew: 0, last: 0, lastErr: "", fresh: false, allowBulk: false, set: "", hold: "", holdV: 0 });
    let meta, busy = false, again = false, timer = 0, status = "idle", unavailable = false, lastPull = 0, applying = false;
    let epoch = 0, blocked = null, snapBusy = false; // epoch: bumped by a local reset so a sync already in flight can't write the old side table back
    const loadMeta = () => { try { const m = JSON.parse(store.get(SYNC_KEY) || "null"); meta = m && m.map ? Object.assign(blank(), m) : meta || blank(); } catch (e) { meta = meta || blank(); } return meta; };
    const saveMeta = () => { store.set(SYNC_KEY, JSON.stringify(meta)); };
    loadMeta();
    if (bootSeeded && !meta.scanned) meta.fresh = true; // this device started with the built-in sample data
    const now = () => Date.now() + (meta.skew || 0);
    const ownTime = (x) => { const v = x && (x.mod || x.updated || x.at || x.created); const n = typeof v === "number" ? v : Date.parse(v || ""); return n > 0 ? n : 1; };
    // Flatten the data into key -> value
    function items(st, prefs) {
      const out = {};
      SYNC_COLS.forEach((c) => (st[c] || []).forEach((x) => { if (x && x.id != null) out[c + "|" + x.id] = x; }));
      ["archive", "trash"].forEach((c) => (st[c] || []).forEach((e) => { if (e && e.item && e.item.id != null) out[c + "|" + e.kind + ":" + e.item.id] = e; }));
      Object.keys(st.plans || {}).forEach((k) => { out["plans|" + k] = st.plans[k]; });
      Object.keys(st.log || {}).forEach((d) => Object.keys(st.log[d] || {}).forEach((c) => { out["log|" + d + "|" + c] = st.log[d][c]; }));
      out["tags|main"] = st.tags || [];
      if (prefs) out["prefs|main"] = prefs;
      return out;
    }
    const myPrefs = () => { const p = {}; SYNC_PREFS.forEach((k) => { p[k] = settings[k] === undefined ? null : settings[k]; }); return p; };
    // Compare the device's data with the side table: new or changed items get a fresh change time.
    function scan() {
      loadMeta();
      const cur = items(state, myPrefs()), map = meta.map, first = !meta.scanned, t0 = now();
      let changed = false;
      Object.keys(cur).forEach((k) => {
        const h = fnv(JSON.stringify(cur[k])), m = map[k];
        if (!m || m.del) { map[k] = { t: first ? (meta.fresh ? 1 : ownTime(cur[k])) : t0, h }; if (first && meta.fresh) map[k].s = 1; changed = true; }
        else if (m.h !== h) { map[k] = { t: Math.max(t0, m.t + 1), h }; changed = true; }
      });
      Object.keys(map).forEach((k) => {
        const m = map[k];
        if (!m.del && !(k in cur)) { map[k] = { t: Math.max(t0, m.t + 1), del: 1 }; changed = true; }
        else if (m.del && m.t < t0 - TOMB_DAYS * 864e5) delete map[k];
      });
      meta.scanned = true; if (changed) meta.dirty = true; saveMeta();
      return changed;
    }
    function buildDoc() {
      const data = JSON.parse(JSON.stringify(serialise({})));
      delete data.app; delete data.version;
      return { app: "fikro", sync: 1, version: DATA_VERSION, at: now(), device: meta.dev, data, prefs: myPrefs(), meta: meta.map };
    }
    // Deterministic tie-break; on equal times a real entry beats a built-in sample one (14.13: a new install's empty name
    // must not replace an existing device's name when both first sync at the same time).
    const wins = (a, b) => a.t > b.t || (a.t === b.t && (!a.s && !!b.s || (!a.s === !b.s && String(a.h || "") > String(b.h || ""))));
    // Merge a cloud copy into this device. Returns { changed: device data changed, push: cloud lacks something }
    function merge(doc, remoteHasData) {
      const lmap = meta.map, rmap = (doc && doc.meta) || {}, rdata = (doc && doc.data) || {};
      const lv = items(state, myPrefs()), rv = items(rdata, doc && doc.prefs ? doc.prefs : null);
      const keys = new Set(Object.keys(lmap).concat(Object.keys(rmap))), take = {}, drop = new Set();
      let push = false, changed = false;
      keys.forEach((k) => {
        const l = lmap[k], r = rmap[k];
        if (!r) {
          if (l && l.s && remoteHasData) { drop.add(k); delete lmap[k]; changed = true; return; } // sample items give way to real data
          if (l) push = true; return;
        }
        if (!l || wins(r, l)) {
          if (r.del) { if (k in lv) { drop.add(k); changed = true; } lmap[k] = { t: r.t, del: 1 }; }
          else if (k in rv) { if (!l || l.h !== r.h || !(k in lv)) changed = true; take[k] = rv[k]; lmap[k] = { t: r.t, h: r.h }; }
          return;
        }
        if (wins(l, r)) push = true;
      });
      if (!changed) { saveMeta(); return { changed: false, push }; }
      // Rebuild the data: device order first, then new items in cloud order.
      const st = JSON.parse(JSON.stringify(serialise({})));
      const put = (k) => k in take;
      SYNC_COLS.concat(["archive", "trash"]).forEach((c) => {
        const keyOf = (x) => (c === "archive" || c === "trash" ? c + "|" + x.kind + ":" + (x.item && x.item.id) : c + "|" + x.id);
        const seen = new Set(), arr = [];
        (st[c] || []).forEach((x) => { const k = keyOf(x); seen.add(k); if (drop.has(k)) return; arr.push(put(k) ? take[k] : x); });
        (rdata[c] || []).forEach((x) => { const k = keyOf(x); if (!seen.has(k) && put(k)) { seen.add(k); arr.push(take[k]); } });
        st[c] = arr;
      });
      st.plans = st.plans || {}; st.log = st.log || {};
      Object.keys(take).concat(Array.from(drop)).forEach((k) => {
        const p = k.split("|");
        if (p[0] === "plans") { if (drop.has(k)) delete st.plans[p[1]]; else st.plans[p[1]] = take[k]; }
        else if (p[0] === "log") { if (drop.has(k)) { if (st.log[p[1]]) delete st.log[p[1]][p[2]]; } else (st.log[p[1]] = st.log[p[1]] || {})[p[2]] = take[k]; }
        else if (p[0] === "tags" && !drop.has(k) && Array.isArray(take[k])) st.tags = take[k];
      });
      Object.keys(st.log).forEach((d) => { if (!Object.keys(st.log[d]).length) delete st.log[d]; });
      let next; try { next = normalise(st); } catch (e) { throw new Error("merge produced unreadable data"); }
      if (Array.isArray(st.tags) && st.tags.length) next.tags = st.tags;
      state = next;
      if (take["prefs|main"]) { const p = take["prefs|main"]; SYNC_PREFS.forEach((k) => { if (k in p && p[k] !== null) settings[k] = p[k]; }); applying = true; saveSettings(); applying = false; try { renderGreeting(); renderLinks(); } catch (e) {} }
      // Adopt the normalised copies so they don't count as new edits on this device.
      const after = items(state, myPrefs());
      Object.keys(take).forEach((k) => { if (k in after && lmap[k]) lmap[k].h = fnv(JSON.stringify(after[k])); });
      Object.keys(after).forEach((k) => { if (!lmap[k]) { lmap[k] = { t: now(), h: fnv(JSON.stringify(after[k])) }; push = true; } });
      saveMeta();
      applying = true; flushSave(); applying = false;
      renderAll();
      return { changed: true, push };
    }
    const pending = () => overlays.some((o) => o.id !== "settings"); // don't change data under an open editor
    async function call(method, body, url) {
      const r = await fetch(url || SYNC_URL, { method, credentials: "same-origin", redirect: "manual", cache: "no-store", headers: body ? { "content-type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
      if (r.type === "opaqueredirect" || r.status === 401 || r.status === 403 || (r.status >= 300 && r.status < 400)) { const e = new Error("signin"); e.code = "signin"; throw e; }
      if (r.status === 404 || r.status === 405) { const e = new Error("unavailable"); e.code = "unavailable"; throw e; }
      if (!/json/.test(r.headers.get("content-type") || "")) { const e = new Error("signin"); e.code = "signin"; throw e; }
      const j = await r.json().catch(() => ({}));
      return { status: r.status, j };
    }
    // Safety net (F09): a push that would delete all, or nearly all, of the cloud's live items is held back.
    // Counts real items only (not tags and prefs, which are always there, nor untouched built-in sample items).
    // An explicit restore or "Send anyway" sets allowBulk.
    function wouldWipe(rmap) {
      let live = 0, kill = 0;
      Object.keys(rmap || {}).forEach((k) => {
        const r = rmap[k]; if (!r || r.del || r.s || /^(tags|prefs)\|/.test(k) || /^(tasks|notes|goals|projects|bills)\|ex-/.test(k)) return; // 14.13: examples (ex-…) don't count either
        live++; const l = meta.map[k]; if (l && l.del && wins(l, r)) kill++;
      });
      return kill >= 5 && kill >= 0.9 * live ? { kill, live } : null;
    }
    // 14.14: "Signed in as <email>" in Settings, asked once per session (only when sync is on and the device is online). Hidden if it fails.
    let who = "", whoAsked = false;
    function whoOnce() {
      if (whoAsked) return; whoAsked = true;
      call("GET", null, "api/whoami").then((r) => { if (r.status === 200 && r.j && typeof r.j.email === "string" && r.j.email) { who = r.j.email; paint(); } }, () => {});
    }
    const halt = (code) => { const e = new Error(code); e.code = code; return e; };
    async function run(why) {
      loadMeta();
      if (!meta.enabled || unavailable || delBusy || !/^https?:$/.test(location.protocol)) return paint();
      if (!navigator.onLine) { status = "offline"; return paint(); }
      whoOnce();
      if (meta.hold) { // 14.14: waiting for the user's choice. Nothing is merged, sent or changed; only the label/emptiness of the new copy is refreshed (a read).
        status = "switched"; paint();
        const ep0 = epoch;
        try { const g = await call("GET"); if (ep0 === epoch && g.status === 200 && typeof g.j.set === "string" && g.j.set) { loadMeta(); if (meta.hold && meta.set && g.j.set === meta.set) { delete meta.hold; delete meta.holdV; saveMeta(); schedule(0); return paint(); } if (meta.hold) { meta.hold = g.j.set; meta.holdV = g.j.version || 0; saveMeta(); } } } catch (e) { /* offline or signed out: keep waiting */ }
        return paint();
      }
      if (busy) { again = true; return; }
      if (pending()) { schedule(4000); return; }
      busy = true; status = "busy"; paint();
      const ep = epoch;
      try {
        if (saveT) flushSave();
        scan();
        for (let tries = 0; tries < 4; tries++) {
          const t1 = Date.now(), g = await call("GET");
          if (ep !== epoch) throw halt("reset"); // this device was reset meanwhile: drop this round
          if (g.status !== 200) throw new Error("server " + g.status);
          if (g.j.serverTime) meta.skew = Math.round(g.j.serverTime - (t1 + Date.now()) / 2);
          lastPull = Date.now();
          // 14.14: the cloud's data set label. A different label (the server went from one shared copy to one copy per account,
          // or the account changed) is a switch, not a deletion: hold sync and let the user choose. Devices from 14.11-14.13
          // have no label and count as "main" once they have synced.
          const srv = typeof g.j.set === "string" ? g.j.set : "", known = meta.set || (meta.base > 0 ? "main" : "");
          if (srv && known && srv !== known) { const e = halt("switched"); e.set = srv; e.ver = g.j.version || 0; throw e; }
          if (srv) meta.set = srv;
          // F03 (14.13): the cloud copy is gone although this device had synced with it: it was deleted (Settings >
          // "Delete my cloud data" on some device). Don't upload everything again; turn sync off here and say so.
          if (!g.j.doc && !g.j.version && meta.base > 0) throw halt("gone");
          let push = meta.dirty || !g.j.version;
          if (g.j.doc && g.j.version !== meta.base) {
            if (pending()) { busy = false; schedule(4000); return; }
            if (saveT) flushSave();
            scan(); // pick up edits made while the request was out
            const m = merge(g.j.doc, true); push = push || m.push;
          } else if (!g.j.doc && meta.fresh) { /* empty cloud: the sample items go up as they are */ }
          meta.base = g.j.version || 0; meta.fresh = false; saveMeta();
          if (!push) break;
          if (saveT) flushSave();
          scan();
          if (!meta.allowBulk && g.j.doc) { blocked = wouldWipe(g.j.doc.meta); if (blocked) throw halt("blocked"); }
          const p = await call("PUT", { baseVersion: meta.base, device: meta.dev, doc: buildDoc() });
          if (ep !== epoch) throw halt("reset");
          if (p.status === 409) continue; // someone else saved first: pull again and merge
          if (p.status === 413) throw new Error(L("Too much data for one cloud copy", "ক্লাউডে রাখার জন্য ডেটা বেশি বড়"));
          if (p.status !== 200 || !p.j.ok) throw new Error("server " + p.status);
          if (p.j.set) meta.set = p.j.set;
          meta.base = p.j.version; meta.dirty = false; meta.allowBulk = false; saveMeta();
          break;
        }
        blocked = null; meta.last = Date.now(); meta.lastErr = ""; saveMeta(); status = meta.dirty ? "pending" : "ok";
      } catch (e) {
        if (e.code === "reset") { /* localReset() already set the status */ }
        else if (e.code === "switched") {
          meta.hold = e.set; meta.holdV = e.ver; status = "switched"; saveMeta();
          if (!meta.noted) { meta.noted = 1; saveMeta(); try { toast(L("Your cloud copy is now separate for each account. Open Settings to choose what to do with this device's data.", "এখন প্রতিটি অ্যাকাউন্টের ক্লাউড কপি আলাদা। এই ডিভাইসের ডেটা নিয়ে কী করবেন তা সেটিংসে বেছে নিন।"), L("Open Settings", "সেটিংস খুলুন"), openSettings, 12000); } catch (x) {} }
        }
        else if (e.code === "gone") { localReset(false); meta.gone = 1; saveMeta(); } // data on this device is kept
        else if (e.code === "blocked") status = "blocked"; // nothing sent; the device and the cloud keep their data
        else if (e.code === "unavailable") { unavailable = true; status = "unavailable"; }
        else if (e.code === "signin") status = "signin";
        else if (!navigator.onLine) status = "offline";
        else { status = "error"; loadMeta(); meta.lastErr = String(e.message || e).slice(0, 120); saveMeta(); }
      }
      busy = false; paint();
      if (again) { again = false; schedule(500); }
    }
    function schedule(ms) { clearTimeout(timer); timer = setTimeout(() => run("timer"), ms); }
    // after every local save: if anything changed, send it ~2 s later (bursts of edits go up together)
    function onSaved() { if (applying || !meta.enabled || unavailable) return; clearTimeout(timer); timer = setTimeout(() => { if (scan()) run("save"); else paint(); }, 2000); }
    const ago = (ms) => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); if (s < 60) return L("just now", "এইমাত্র"); const m = Math.round(s / 60); if (m < 60) return L(m + " min ago", bnDigits(String(m)) + " মিনিট আগে"); const h = Math.round(m / 60); if (h < 48) return L(h + " h ago", bnDigits(String(h)) + " ঘণ্টা আগে"); return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
    function text() {
      if (!/^https?:$/.test(location.protocol)) return L("Cloud sync works when BirdsVee is opened from its website.", "ওয়েবসাইট থেকে BirdsVee খুললে ক্লাউড সিঙ্ক চলে।");
      if (meta.hold) return meta.holdV > 0
        ? L("BirdsVee now keeps a separate cloud copy for each account. Your account already has a cloud copy (from another device). Everything on this device is kept and nothing was uploaded.", "BirdsVee এখন প্রতিটি অ্যাকাউন্টের জন্য আলাদা ক্লাউড কপি রাখে। আপনার অ্যাকাউন্টে (অন্য ডিভাইস থেকে) আগেই একটি ক্লাউড কপি আছে। এই ডিভাইসের সবকিছু রাখা আছে এবং কিছুই আপলোড হয়নি।")
        : L("BirdsVee now keeps a separate cloud copy for each account. Your account's cloud copy is new and empty. Everything on this device is kept and nothing was uploaded.", "BirdsVee এখন প্রতিটি অ্যাকাউন্টের জন্য আলাদা ক্লাউড কপি রাখে। আপনার অ্যাকাউন্টের ক্লাউড কপি নতুন ও খালি। এই ডিভাইসের সবকিছু রাখা আছে এবং কিছুই আপলোড হয়নি।");
      if (!meta.enabled && meta.kept) return L("Sync is off on this device. Everything here is kept and nothing was uploaded. Turn sync on to upload this device's data to your account's own cloud copy.", "এই ডিভাইসে সিঙ্ক বন্ধ। এখানকার সবকিছু রাখা আছে এবং কিছুই আপলোড হয়নি। আপনার অ্যাকাউন্টের নিজস্ব ক্লাউড কপিতে এই ডিভাইসের ডেটা আপলোড করতে সিঙ্ক চালু করুন।");
      if (!meta.enabled && meta.gone) return L("Your cloud data was deleted, so sync was turned off on this device. Your data here is kept. Turn sync on to start a new cloud copy from this device.", "আপনার ক্লাউড ডেটা মুছে ফেলা হয়েছে, তাই এই ডিভাইসে সিঙ্ক বন্ধ করা হয়েছে। এখানকার ডেটা থেকে গেছে। এই ডিভাইস থেকে নতুন ক্লাউড কপি শুরু করতে সিঙ্ক চালু করুন।");
      if (!meta.enabled) return L("Off on this device. Changes stay here only.", "এই ডিভাইসে বন্ধ। পরিবর্তন শুধু এখানে থাকে।");
      if (status === "unavailable") return L("Cloud sync isn't available on this address.", "এই ঠিকানায় ক্লাউড সিঙ্ক নেই।");
      if (status === "busy") return L("Syncing…", "সিঙ্ক হচ্ছে…");
      if (status === "offline") return L("Offline. Changes are saved here and will sync when you're back online.", "অফলাইন। পরিবর্তন এখানে সেভ আছে, অনলাইনে ফিরলে সিঙ্ক হবে।");
      if (status === "signin") return L("Sign-in needed. Reload BirdsVee to sign in again; your changes are safe here.", "আবার সাইন-ইন দরকার। BirdsVee রিলোড করুন; পরিবর্তন এখানে নিরাপদ।");
      if (status === "blocked" && blocked) return L("This device would remove almost everything from the cloud (" + blocked.kill + " of " + blocked.live + " items), so it was not sent. Nothing changed in the cloud or on your other devices. If you meant it, tap “Send anyway”. If not, tap “Get the cloud copy back”.",
        "এই ডিভাইস ক্লাউড থেকে প্রায় সবকিছু মুছে দিত (" + bnDigits(blocked.live + "টির মধ্যে " + blocked.kill) + "টি), তাই পাঠানো হয়নি। ক্লাউডে বা অন্য ডিভাইসে কিছুই বদলায়নি। ইচ্ছা করে মুছে থাকলে “তবুও পাঠান” চাপুন। না হলে “ক্লাউড কপি ফেরত আনুন” চাপুন।");
      if (status === "error") return L("Couldn't sync", "সিঙ্ক হয়নি") + (meta.lastErr ? " (" + meta.lastErr + ")" : "") + L(". Will try again.", "। আবার চেষ্টা হবে।");
      if (meta.last) return L("Synced " + ago(meta.last) + (meta.dirty ? " · changes waiting" : "") + ".", "সিঙ্ক হয়েছে " + ago(meta.last) + (meta.dirty ? " · কিছু পরিবর্তন বাকি" : "") + "।");
      return L("Not synced yet.", "এখনো সিঙ্ক হয়নি।");
    }
    function paint() {
      const el = $("sSyncTxt"); if (!el) return;
      el.textContent = text();
      const tg = $("sSyncOn"); if (tg) tg.checked = !!meta.enabled;
      const wh = $("sSyncWho"); if (wh) { wh.hidden = !(who && meta.enabled); wh.textContent = who ? L("Signed in as ", "সাইন-ইন করা আছে: ") + who : ""; }
      const sw2 = $("sSyncSw"); if (sw2) sw2.hidden = !meta.hold;
      const su = $("sSwUp"); if (su) su.textContent = meta.holdV > 0 ? L("Join my account's cloud copy", "আমার অ্যাকাউন্টের ক্লাউড কপিতে যোগ দিন") : L("Upload this device's data to my account", "আমার অ্যাকাউন্টে এই ডিভাইসের ডেটা আপলোড করুন");
      const sk = $("sSwKeep"); if (sk) sk.textContent = L("Keep it on this device only", "শুধু এই ডিভাইসে রাখুন");
      const b = $("sSyncNow"); if (b) { b.disabled = !meta.enabled || !!meta.hold || status === "busy"; b.textContent = L("Sync now", "এখনই সিঙ্ক"); }
      const lb = $("sSyncLbl"); if (lb) lb.textContent = L("Sync this device", "এই ডিভাইস সিঙ্ক করুন");
      const h = $("sSyncH"); if (h) h.textContent = L("Cloud sync", "ক্লাউড সিঙ্ক");
      const n = $("sSyncNote"); if (n) n.textContent = L("Tasks, notes, plans, payments, lists and your name/prayer settings sync between your devices. Note images stay on each device.", "কাজ, নোট, পরিকল্পনা, পেমেন্ট, তালিকা আর নাম/নামাজের সেটিং আপনার ডিভাইসগুলোর মধ্যে সিঙ্ক হয়। নোটের ছবি প্রতিটি ডিভাইসেই থাকে।");
      const fx = $("sSyncFix"); if (fx) fx.hidden = !(status === "blocked" && blocked && meta.enabled);
      const sf = $("sSyncForce"); if (sf) sf.textContent = L("Send anyway", "তবুও পাঠান");
      const sr = $("sSyncRejoin"); if (sr) sr.textContent = L("Get the cloud copy back", "ক্লাউড কপি ফেরত আনুন");
      const sb = $("sSnapBtn"), why = snapBlocker();
      if (sb) { sb.disabled = !!why || snapBusy; sb.textContent = L("Restore from a cloud snapshot", "ক্লাউড স্ন্যাপশট থেকে ফেরত আনুন"); sb.setAttribute("aria-describedby", why ? "sSnapWhy" : "sSnapMsg"); }
      const sw = $("sSnapWhy"); if (sw) { sw.textContent = why; sw.hidden = !why; }
      if (why && $("sSnapBox")) $("sSnapBox").hidden = true;
    }
    /* F09: "Start fresh" and the lock screen's ERASE clear this device only. The side table starts over (new device id,
       empty map, base 0, not scanned) and sync is turned off, so nothing is pushed. Turning sync on again makes this
       device join like a new one: it pulls and merges the cloud copy, and nothing in the cloud is deleted. */
    function localReset(on) {
      epoch++; clearTimeout(timer); again = false; blocked = null;
      meta = blank(); meta.enabled = !!on; saveMeta();
      status = "idle"; paint();
    }
    if ($("sSyncNow")) $("sSyncNow").onclick = () => { unavailable = false; run("button"); };
    /* 14.14: the two choices after a data-set switch (see "switched" in run()). Both start the side table over (localReset), so
       nothing is merged or deleted by the switch itself: (a) turns sync on and this device joins the account's copy like a new
       device (its items go up / are merged in, nothing is deleted); (b) keeps everything here with sync off, ready to upload later. */
    if ($("sSwUp")) $("sSwUp").onclick = () => {
      loadMeta(); if (!meta.hold) return;
      const join = meta.holdV > 0;
      if (!confirm(join
        ? L("Join your account's cloud copy? This device's items are merged into it. Nothing is deleted on this device or in the cloud.", "আপনার অ্যাকাউন্টের ক্লাউড কপিতে যোগ দেবেন? এই ডিভাইসের আইটেম তাতে মেশানো হবে। এই ডিভাইসে বা ক্লাউডে কিছুই মোছা হবে না।")
        : L("Upload this device's data to your account's new cloud copy? Nothing is deleted on this device or anywhere else.", "আপনার অ্যাকাউন্টের নতুন ক্লাউড কপিতে এই ডিভাইসের ডেটা আপলোড করবেন? এই ডিভাইসে বা অন্য কোথাও কিছুই মোছা হবে না।"))) return;
      localReset(true); run("switch");
    };
    if ($("sSwKeep")) $("sSwKeep").onclick = () => {
      loadMeta(); if (!meta.hold) return;
      const lbl = meta.hold; localReset(false); meta.set = lbl; meta.kept = 1; saveMeta(); paint();
    };
    if ($("sSyncOn")) $("sSyncOn").onchange = function () { loadMeta(); meta.enabled = this.checked; if (meta.enabled) { delete meta.gone; delete meta.kept; } saveMeta(); paint(); if (meta.enabled) run("toggle"); };
    if ($("sSyncForce")) $("sSyncForce").onclick = () => {
      if (!confirm(L("Send anyway? The items deleted on this device are then removed from the cloud and from your other devices at their next sync. The cloud keeps daily snapshots for 30 days.", "তবুও পাঠাবেন? এই ডিভাইসে মোছা আইটেমগুলো তখন ক্লাউড থেকে আর পরের সিঙ্কে অন্য ডিভাইস থেকেও মুছে যাবে। ক্লাউডে ৩০ দিনের দৈনিক স্ন্যাপশট থাকে।"))) return;
      loadMeta(); meta.allowBulk = true; saveMeta(); run("force");
    };
    if ($("sSyncRejoin")) $("sSyncRejoin").onclick = () => {
      if (!confirm(L("Get the cloud copy back? This device downloads your cloud data again and merges it with what is here. Nothing is deleted from the cloud.", "ক্লাউড কপি ফেরত আনবেন? এই ডিভাইস আবার ক্লাউডের ডেটা নামিয়ে এখানে যা আছে তার সাথে মিলিয়ে নেবে। ক্লাউড থেকে কিছু মোছা হবে না।"))) return;
      localReset(true); run("rejoin");
    };

    /* F03 (14.13): "Delete my cloud data". The server deletes the cloud copy and all its snapshots (DELETE /api/account);
       then this device's sync is turned off and its side table starts over (localReset), so nothing goes up again.
       Optionally this device's data is cleared too (like "Start fresh"). Another device that later finds the cloud empty
       although it had synced before turns its own sync off instead of uploading (see "gone" in run()). */
    let delBusy = false;
    async function deleteCloud(clearLocal) {
      if (delBusy) return { ok: false, msg: "" };
      if (!/^https?:$/.test(location.protocol)) return { ok: false, msg: L("Cloud data can be deleted when BirdsVee is opened from its website.", "ওয়েবসাইট থেকে BirdsVee খুললে ক্লাউড ডেটা মোছা যায়।") };
      if (!navigator.onLine) return { ok: false, msg: L("You're offline. Connect to the internet to delete your cloud data.", "আপনি অফলাইনে। ক্লাউড ডেটা মুছতে ইন্টারনেটে যুক্ত হন।") };
      delBusy = true; epoch++; clearTimeout(timer); again = false; // a sync already in flight is dropped (see epoch)
      try {
        for (let i = 0; busy && i < 150; i++) await new Promise((res) => setTimeout(res, 100));
        const r = await call("DELETE", null, "api/account");
        if (r.status !== 200 || !r.j.ok) throw new Error("server " + r.status);
        localReset(false);
        if (clearLocal) { state = emptyState(); save(); flushSave(); gcImagesSoon(); renderAll(); }
        const d = r.j.deleted || {}, s = +d.snapshots || 0;
        return { ok: true, deleted: d, msg: L("Your cloud data was deleted (" + (d.docs ? "the cloud copy and " : "") + s + (s === 1 ? " snapshot" : " snapshots") + "). Sync is now off on this device" + (clearLocal ? " and its data was cleared." : "; its data is still here."),
          "আপনার ক্লাউড ডেটা মুছে ফেলা হয়েছে (" + (d.docs ? "ক্লাউড কপি আর " : "") + bnDigits(String(s)) + "টি স্ন্যাপশট)। এই ডিভাইসে সিঙ্ক এখন বন্ধ" + (clearLocal ? ", আর এর ডেটাও মোছা হয়েছে।" : "; এর ডেটা এখানেই আছে।")) };
      } catch (e) {
        const msg = e && e.code === "signin" ? L("Sign-in needed. Reload BirdsVee to sign in, then try again.", "সাইন-ইন দরকার। BirdsVee রিলোড করে সাইন-ইন করুন, তারপর আবার চেষ্টা করুন।")
          : e && e.code === "unavailable" ? L("Deleting cloud data isn't available on this address.", "এই ঠিকানায় ক্লাউড ডেটা মোছা যায় না।")
          : L("Couldn't delete the cloud data", "ক্লাউড ডেটা মোছা যায়নি") + (e && e.message ? " (" + String(e.message).slice(0, 80) + ")" : "") + L(". Nothing was changed.", "। কিছুই বদলানো হয়নি।");
        if (meta.enabled) schedule(1500); // carry on syncing as before
        return { ok: false, msg };
      } finally { delBusy = false; paint(); }
    }
    if ($("sDelCloud")) {
      const box = $("sDelBox"), msg = $("sDelMsg");
      const show = (on) => { box.hidden = !on; $("sDelCloud").setAttribute("aria-expanded", on ? "true" : "false"); if (on) { $("sDelTxt").value = ""; $("sDelLocal").checked = false; msg.textContent = ""; $("sDelTxt").focus(); } };
      $("sDelCloud").onclick = () => show(box.hidden);
      $("sDelCancel").onclick = () => show(false);
      $("sDelGo").onclick = async () => {
        if ($("sDelTxt").value.trim().toUpperCase() !== "DELETE") { msg.textContent = L("Type DELETE in the box to confirm.", "নিশ্চিত করতে বক্সে DELETE লিখুন।"); $("sDelTxt").focus(); return; }
        $("sDelGo").disabled = true; box.dataset.state = "busy"; msg.textContent = L("Deleting your cloud data…", "আপনার ক্লাউড ডেটা মোছা হচ্ছে…");
        const r = await deleteCloud($("sDelLocal").checked);
        $("sDelGo").disabled = false; box.dataset.state = r.ok ? "done" : "error"; msg.textContent = r.msg;
        if (r.ok) $("sDelTxt").value = "";
      };
    }

    /* F10: restore a daily cloud snapshot. The snapshot's data replaces this device's data, every item gets a change
       time newer than anything in the cloud or here, and items not in the snapshot become deletions, so the next push
       wins on every device. That one push may delete most items, so it is allowed explicitly (allowBulk). */
    const dhakaToday = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
    const snapDate = (day) => { const d = new Date(day + "T00:00:00Z"); return isNaN(d) ? day : d.toLocaleDateString(settings.lang === "bn" ? "bn-BD" : "en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
    function snapBlocker() {
      if (!/^https?:$/.test(location.protocol)) return L("Snapshots are available when BirdsVee is opened from its website.", "ওয়েবসাইট থেকে BirdsVee খুললে স্ন্যাপশট পাওয়া যায়।");
      if (meta.hold) return L("Choose what to do with this device's data first (see above).", "আগে এই ডিভাইসের ডেটা নিয়ে কী করবেন তা বেছে নিন (উপরে দেখুন)।");
      if (!meta.enabled) return L("Turn on sync for this device to restore a cloud snapshot.", "ক্লাউড স্ন্যাপশট ফেরত আনতে এই ডিভাইসে সিঙ্ক চালু করুন।");
      if (!navigator.onLine || status === "offline") return L("You're offline. Connect to the internet to restore a cloud snapshot.", "আপনি অফলাইনে। ক্লাউড স্ন্যাপশট ফেরত আনতে ইন্টারনেটে যুক্ত হন।");
      if (status === "signin") return L("Sign-in needed. Reload BirdsVee to sign in, then try again.", "সাইন-ইন দরকার। BirdsVee রিলোড করে সাইন-ইন করুন, তারপর আবার চেষ্টা করুন।");
      if (status === "unavailable") return L("Cloud snapshots aren't available on this address.", "এই ঠিকানায় ক্লাউড স্ন্যাপশট নেই।");
      return "";
    }
    const snapCount = (d) => {
      const n = (a) => (Array.isArray(a) ? a.length : 0), parts = [];
      const add = (c, en1, en, bn) => { if (c) parts.push(L(c + " " + (c === 1 ? en1 : en), bnDigits(String(c)) + "টি " + bn)); };
      add(n(d.tasks), "task", "tasks", "কাজ"); add(n(d.notes), "note", "notes", "নোট"); add(n(d.bills), "payment", "payments", "পেমেন্ট");
      add(n(d.goals), "goal", "goals", "লক্ষ্য"); add(n(d.projects), "project", "projects", "প্রজেক্ট"); add(n(d.lists), "list", "lists", "লিস্ট");
      return parts.length ? parts.join(", ") : L("no items", "কোনো আইটেম নেই");
    };
    function snapErr(e) {
      if (e && e.code === "signin") status = "signin";
      else if (!navigator.onLine) status = "offline";
      return L("Couldn't load cloud snapshots", "ক্লাউড স্ন্যাপশট আনা যায়নি") + (e && !e.code && e.message ? " (" + String(e.message).slice(0, 80) + ")" : "") + ".";
    }
    async function openSnaps() {
      const box = $("sSnapBox"), list = $("sSnapList"), msg = $("sSnapMsg");
      if (snapBlocker() || snapBusy) return paint();
      box.hidden = false; box.dataset.state = "loading"; list.innerHTML = ""; msg.textContent = L("Loading snapshots…", "স্ন্যাপশট আনা হচ্ছে…");
      try {
        const r = await call("GET", null, SYNC_URL + "/snapshots");
        if (r.status !== 200) throw new Error("server " + r.status);
        const snaps = (r.j.snapshots || []).filter((s) => s && /^\d{4}-\d{2}-\d{2}$/.test(s.day)).sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 30);
        box.dataset.state = "list";
        if (!snaps.length) { msg.textContent = L("No cloud snapshots yet. The cloud keeps one copy a day, from before that day's first change.", "এখনো কোনো ক্লাউড স্ন্যাপশট নেই। ক্লাউড প্রতিদিন একটি কপি রাখে, সেদিনের প্রথম পরিবর্তনের আগের।"); return; }
        msg.textContent = L("Pick a day. Each snapshot is the cloud copy from before that day's first change.", "একটি দিন বাছুন। প্রতিটি স্ন্যাপশট সেদিনের প্রথম পরিবর্তনের আগের ক্লাউড কপি।");
        const today = dhakaToday();
        snaps.forEach((s) => {
          const li = document.createElement("li"), b = document.createElement("button");
          b.type = "button"; b.className = "x-btn2 x-snap"; b.dataset.day = s.day;
          b.textContent = snapDate(s.day) + (s.day === today ? L(" · today", " · আজ") : "") + (s.bytes ? " · " + (settings.lang === "bn" ? bnDigits(fmtBytes(s.bytes)) : fmtBytes(s.bytes)) : "");
          b.onclick = () => restoreSnap(s.day, snaps.some((x) => x.day === today));
          li.appendChild(b); list.appendChild(li);
        });
        list.querySelector("button").focus();
      } catch (e) { box.dataset.state = "error"; msg.textContent = snapErr(e); paint(); }
    }
    async function restoreSnap(day, hasToday) {
      if (snapBusy) return;
      const box = $("sSnapBox"), msg = $("sSnapMsg"), date = snapDate(day);
      snapBusy = true; paint(); box.dataset.state = "loading";
      try {
        msg.textContent = L("Loading the copy from " + date + "…", date + "-এর কপি আনা হচ্ছে…");
        const r = await call("GET", null, SYNC_URL + "/snapshot?day=" + encodeURIComponent(day));
        const data = r.j && r.j.doc && r.j.doc.data;
        if (r.status !== 200 || !data || !Array.isArray(data.tasks)) throw new Error(L("that snapshot couldn't be read", "স্ন্যাপশটটি পড়া যায়নি"));
        let next; try { next = normalise(Object.assign({ notes: [] }, data)); } catch (e) { throw new Error(L("that snapshot couldn't be read", "স্ন্যাপশটটি পড়া যায়নি")); }
        if (Array.isArray(data.tags) && data.tags.length) next.tags = data.tags;
        const keep = hasToday
          ? L("Today's snapshot (the cloud copy from before today's first change) stays in this list, but changes made since then today are not in any snapshot: export a backup first if you might want them.", "আজকের স্ন্যাপশট (আজকের প্রথম পরিবর্তনের আগের ক্লাউড কপি) এই তালিকায় থাকবে, কিন্তু তারপর আজ যা বদলেছে তা কোনো স্ন্যাপশটে নেই: দরকার হতে পারে মনে হলে আগে একটি ব্যাকআপ এক্সপোর্ট করুন।")
          : L("Your current cloud copy is kept as today's snapshot, so you can come back to it from this list.", "আপনার এখনকার ক্লাউড কপি আজকের স্ন্যাপশট হিসেবে থাকবে, তাই এই তালিকা থেকে আবার সেটিতে ফিরতে পারবেন।");
        if (!confirm(L("Replace the data on all your devices with the copy from " + date + " (" + snapCount(data) + ")?\n\nThis device changes now and your other devices get the same copy at their next sync. Anything added or changed after that copy is removed. Note images stay on this device. " + keep,
          "আপনার সব ডিভাইসের ডেটা " + date + "-এর কপি (" + snapCount(data) + ") দিয়ে বদলে দেবেন?\n\nএই ডিভাইস এখনই বদলাবে, অন্য ডিভাইসগুলো পরের সিঙ্কে একই কপি পাবে। ওই কপির পরে যা যোগ বা বদলানো হয়েছে তা মুছে যাবে। নোটের ছবি এই ডিভাইসে থেকে যাবে। " + keep))) {
          box.dataset.state = "list"; msg.textContent = L("Nothing was changed.", "কিছুই বদলানো হয়নি।"); return;
        }
        // The cloud's current side table too, so items this device hasn't pulled yet are also replaced.
        const g = await call("GET");
        if (g.status !== 200) throw new Error("server " + g.status);
        if (saveT) flushSave();
        loadMeta();
        const rmap = (g.j.doc && g.j.doc.meta) || {}, old = meta.map;
        let top = now();
        [old, rmap].forEach((m) => Object.keys(m).forEach((k) => { if (m[k] && m[k].t >= top) top = m[k].t + 1; }));
        state = next;
        const cur = items(state, myPrefs()), map = {};
        new Set(Object.keys(old).concat(Object.keys(rmap), Object.keys(cur))).forEach((k) => {
          if (k === "prefs|main" && old[k] && !old[k].del) { map[k] = old[k]; return; } // only the data is restored, not this device's settings
          map[k] = k in cur ? { t: top, h: fnv(JSON.stringify(cur[k])) } : { t: top, del: 1 };
        });
        meta.map = map; meta.scanned = true; meta.dirty = true; meta.allowBulk = true; saveMeta();
        applying = true; flushSave(); applying = false;
        renderAll();
        snapBusy = false;
        msg.textContent = L("Restored the copy from " + date + " on this device. Sending it to the cloud…", date + "-এর কপি এই ডিভাইসে ফেরত আনা হয়েছে। ক্লাউডে পাঠানো হচ্ছে…");
        for (let i = 0; busy && i < 150; i++) await new Promise((res) => setTimeout(res, 100)); // let a sync already in flight finish first
        await run("restore");
        loadMeta();
        box.dataset.state = "done";
        msg.textContent = !meta.dirty
          ? L("Restored the copy from " + date + ". Your other devices get it at their next sync.", date + "-এর কপি ফেরত আনা হয়েছে। অন্য ডিভাইসগুলো পরের সিঙ্কে এটি পাবে।")
          : L("Restored the copy from " + date + " on this device. It goes to the cloud as soon as sync works again.", date + "-এর কপি এই ডিভাইসে ফেরত আনা হয়েছে। সিঙ্ক আবার চললেই ক্লাউডে যাবে।");
      } catch (e) { box.dataset.state = "error"; msg.textContent = snapErr(e); }
      finally { snapBusy = false; paint(); }
    }
    if ($("sSnapBtn")) $("sSnapBtn").onclick = openSnaps;
    const pull = () => { if (document.visibilityState === "visible" && Date.now() - lastPull > 15000) run("focus"); };
    document.addEventListener("visibilitychange", pull);
    window.addEventListener("focus", pull);
    window.addEventListener("online", () => run("online"));
    window.addEventListener("offline", () => { status = "offline"; paint(); });
    setInterval(() => { if (document.visibilityState === "visible") run("interval"); }, 5 * 60e3);
    setTimeout(() => run("load"), 800);
    return { run, scan, merge: (doc) => merge(doc, true), onSaved, paint, status: () => status, meta: () => (loadMeta(), JSON.parse(JSON.stringify(meta))), buildDoc, text: () => text(), localReset, openSnaps, restoreSnap, deleteCloud };
  })();
  window.Fikro = {
    version: 14, doneGroups, openDone, release: APP_VERSION, build: APP_BUILD, APP_BUILT, splitSteps, stepsFromPaste, briefData, briefSummary, openBrief, maybeBrief, briefIcs, parseListLine, lstNormQty, lstQtyNum, openHelp, HELP, parseListItem, listTotals, normList, renderLists, openList, closeList, newList, addListItems, listText, uiStyle, setStyle, iconize, setLang, lang, bnText, dhakaNow, nextPrayer, CATS: CATS.slice(), SCENES: SCENES.slice(), periodOf, greetingFor, bgUrl, parse: parseQuick, nextDue, streak, groupOf, normalise,
    storage: () => (persistent ? "local" : "memory"), state: () => state, settings: () => settings,
    reorder: (id, beforeId) => { const r = reorder(id, beforeId); renderAll(); return r; },
    complete: (id) => { const t = findTask(id); return t ? completeTask(t, null) : null; },
    showTab, tab: () => tab, overlays: () => overlays.map((o) => o.id),
    bg: () => ({ visible: root.classList.contains("has-bg"), scene: bgState.shown, pending: bgState.pending, wanted: sceneWanted(), preloaded: Array.from(bgState.preloaded) }),
    setClock: (d) => { clockOverride = d ? new Date(d).getTime() : null; bgTick(); },
    banner: () => { const l = $$("#hero > .x-scenic__img").find((x) => x.classList.contains("is-on")); return { scene: root.classList.contains("has-scene") ? bgState.shown : "", image: l ? l.style.backgroundImage : "" }; },
    // v5 planning + reminders
    weekKey, periodKey, goalProgress: (id) => goalProgress(findGoal(id)), projProgress: (id) => projProgress(findProject(id)),
    gcalUrl, icsFor, dhakaToUtc, checkReminders,
    plan: () => ({ seg: settings.planSeg, view: settings.planView, date: planDate }),
    setPlanDate: (d) => { planDate = d; renderPlan(true); },
    // v6
    flush: () => { flushSave(); renderEverything(); }, flushSave, renderAll, dataRev: () => dataRev, normPri, unitCount, prayerTimes, insights: (at) => buildInsights(at ? new Date(at) : clock()),
    openSearch, openReview, openShutdown, closeDay, openTriage, quadrantOf, nextPrayer, mergeState: (a, b) => mergeState(a, b), setTasksView: (v) => { settings.tasksView = v; renderAll(); },
    search: (q, opt) => searchRun(q, opt), searchIndex: () => searchIndexInfo(), mergeImport: (txt) => importText(txt, "merge"), lock: () => lockApi,
    // v7
    hijri: (d, o) => hijriAt(d ? new Date(d) : clock(), o), hijriOf, hijriTabular, billNext, billStatus, billSummary, markPaid: (id) => { const b = findBill(id); return b ? markPaid(b) : null; },
    billIcs, billGcal, billRrule, fmtMoney, toBin: (kind, id, where) => { const a = state[KIND_ARR[kind]], x = a && a.find((y) => y.id === id); return x ? toBin(kind, x, where) : null; },
    restore: restoreFromBin, purgeTrash, emptyTrash, deleteForever, openBin, suggest: (t, n) => suggestFor(t, n), verbOf, payOffer, payAmount, sugUI: () => ({ cap: capSug, q: qSug }),
    attachImages: (noteId, files) => { const n = findNote(noteId); return n ? attachImages(n, files) : Promise.resolve([]); }, imgKeys, imgGet, gcImages, exportImages, importImages, imgStats, imgBackend: () => imgBackend,
    backupWithImages: () => exportImages().then((m) => JSON.parse(JSON.stringify(serialise({ images: m })))), openViewer: (noteId, i) => openViewer(findNote(noteId), i), openBillSheet: (id) => openBillSheet(id ? findBill(id) : null),
    pinFilter: (k) => applyPinChip(k), renderPinChips,
    // v8
    addShared, errLog, toast, swUpdate: () => swUpdate, swResume, nearEdge, appBadge,
    // v14.11
    sync: () => syncApi, exportJSON: () => JSON.stringify(serialise({ exported: new Date().toISOString(), appVersion: APP_VERSION, build: APP_BUILD, schema: SCHEMA_DOC })), importJSON: (txt, mode) => importText(txt, mode || "replace")
  };
})();
