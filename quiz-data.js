/* ==========================================================================
   FLAG QUEST — Country Data
   Country list per continent. Flag URLs use flagpedia.net per Claude.md
   (high-quality CDN, no auth needed, supports w160/w320/w640 sizes).

   Format: ISO 3166-1 alpha-2 code (lowercase) → flagpedia URL
   We store the code only; flag URL is generated on demand. Cleaner data,
   smaller file, and we can swap CDNs later by changing one function.
   ========================================================================== */

(function () {
  'use strict';

  // 5+ countries per continent so we can pick 5 random ones each play.
  // More countries = more replay value before kids see the same flags.
  // Codes are ISO 3166-1 alpha-2, which flagpedia.net uses directly.
  const COUNTRIES = {
    'africa': [
      { code: 'eg', name: 'Egypt'         },
      { code: 'za', name: 'South Africa'  },
      { code: 'ng', name: 'Nigeria'       },
      { code: 'ke', name: 'Kenya'         },
      { code: 'ma', name: 'Morocco'       },
      { code: 'gh', name: 'Ghana'         },
      { code: 'et', name: 'Ethiopia'      },
      { code: 'tz', name: 'Tanzania'      }
    ],
    'europe': [
      { code: 'fr', name: 'France'        },
      { code: 'de', name: 'Germany'       },
      { code: 'it', name: 'Italy'         },
      { code: 'es', name: 'Spain'         },
      { code: 'gb', name: 'United Kingdom'},
      { code: 'gr', name: 'Greece'        },
      { code: 'pt', name: 'Portugal'      },
      { code: 'nl', name: 'Netherlands'   },
      { code: 'se', name: 'Sweden'        },
      { code: 'pl', name: 'Poland'        }
    ],
    'asia': [
      { code: 'jp', name: 'Japan'         },
      { code: 'cn', name: 'China'         },
      { code: 'in', name: 'India'         },
      { code: 'kr', name: 'South Korea'   },
      { code: 'th', name: 'Thailand'      },
      { code: 'vn', name: 'Vietnam'       },
      { code: 'id', name: 'Indonesia'     },
      { code: 'sg', name: 'Singapore'     }
    ],
    'north-america': [
      { code: 'us', name: 'United States' },
      { code: 'ca', name: 'Canada'        },
      { code: 'mx', name: 'Mexico'        },
      { code: 'cu', name: 'Cuba'          },
      { code: 'jm', name: 'Jamaica'       },
      { code: 'cr', name: 'Costa Rica'    },
      { code: 'pa', name: 'Panama'        }
    ],
    'south-america': [
      { code: 'br', name: 'Brazil'        },
      { code: 'ar', name: 'Argentina'     },
      { code: 'cl', name: 'Chile'         },
      { code: 'pe', name: 'Peru'          },
      { code: 'co', name: 'Colombia'      },
      { code: 've', name: 'Venezuela'     },
      { code: 'uy', name: 'Uruguay'       }
    ],
    'oceania': [
      { code: 'au', name: 'Australia'     },
      { code: 'nz', name: 'New Zealand'   },
      { code: 'fj', name: 'Fiji'          },
      { code: 'pg', name: 'Papua New Guinea' },
      { code: 'ws', name: 'Samoa'         },
      { code: 'to', name: 'Tonga'         }
    ],
    'antarctica': [
      // Antarctica has no countries, so we use research-station nations.
      // Kids learn that Antarctica is shared, not owned — sneaky lesson!
      { code: 'aq', name: 'Antarctica'    },
      { code: 'no', name: 'Norway'        },
      { code: 'cl', name: 'Chile'         },
      { code: 'ar', name: 'Argentina'     },
      { code: 'ru', name: 'Russia'        },
      { code: 'us', name: 'United States' }
    ]
  };

  /**
   * Return the flagpedia.net URL for a country code at a given size.
   * w320 is a good default — sharp on retina, small enough to load fast.
   */
  function flagUrl(code, size = 'w320') {
    return `https://flagcdn.com/${size}/${code.toLowerCase()}.png`;
  }

  /**
   * Get all countries for a continent. Returns a copy so callers can't
   * accidentally mutate the master list with .sort() etc.
   */
  function getCountries(continentId) {
    const list = COUNTRIES[continentId];
    return list ? [...list] : [];
  }

  window.QuizData = { getCountries, flagUrl };
})();
