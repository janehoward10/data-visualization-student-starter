import {
    useEffect,
    useMemo,
    useState,
  } from 'react';
  
  import {
    csv,
    geoAlbersUsa,
    geoPath,
    scaleBand,
    scaleLinear,
  } from 'd3';
  
  import { feature } from 'topojson-client';
  
  import us from 'us-atlas/states-10m.json';
  import zipcodes from 'zipcodes-us';
  
  type HospitalRow = {
    'Facility ID': string;
    'Facility Name': string;
    Address: string;
    'City/Town': string;
    State: string;
    'ZIP Code': string;
    'Hospital Type': string;
    'Hospital Ownership': string;
    'Emergency Services': string;
    'Hospital overall rating': string;
  
    'Count of Facility MORT Measures': string;
    'Count of MORT Measures Better': string;
    'Count of MORT Measures No Different': string;
    'Count of MORT Measures Worse': string;
  
    'Count of Facility Safety Measures': string;
    'Count of Safety Measures Better': string;
    'Count of Safety Measures No Different': string;
    'Count of Safety Measures Worse': string;
  
    'Count of Facility READM Measures': string;
    'Count of READM Measures Better': string;
    'Count of READM Measures No Different': string;
    'Count of READM Measures Worse': string;
  
    'Count of Facility Pt Exp Measures': string;
    'Count of Facility TE Measures': string;
  };
  
  type MappedHospital = HospitalRow & {
    latitude: number;
    longitude: number;
  };
  
  type TabName =
    | 'Explore'
    | 'Compare'
    | 'Hospital Profile';
  
  type TooltipData = {
    x: number;
    y: number;
    hospital: HospitalRow;
  } | null;
  
  const STATE_FIPS: Record<string, string> = {
    AL: '01',
    AK: '02',
    AZ: '04',
    AR: '05',
    CA: '06',
    CO: '08',
    CT: '09',
    DE: '10',
    DC: '11',
    FL: '12',
    GA: '13',
    HI: '15',
    ID: '16',
    IL: '17',
    IN: '18',
    IA: '19',
    KS: '20',
    KY: '21',
    LA: '22',
    ME: '23',
    MD: '24',
    MA: '25',
    MI: '26',
    MN: '27',
    MS: '28',
    MO: '29',
    MT: '30',
    NE: '31',
    NV: '32',
    NH: '33',
    NJ: '34',
    NM: '35',
    NY: '36',
    NC: '37',
    ND: '38',
    OH: '39',
    OK: '40',
    OR: '41',
    PA: '42',
    RI: '44',
    SC: '45',
    SD: '46',
    TN: '47',
    TX: '48',
    UT: '49',
    VT: '50',
    VA: '51',
    WA: '53',
    WV: '54',
    WI: '55',
    WY: '56',
  };
  
  function numberValue(
    value: string | undefined,
  ) {
    if (
      value === undefined ||
      value === null ||
      value.trim() === ''
    ) {
      return 0;
    }
  
    const parsed = Number(value);
  
    return Number.isNaN(parsed)
      ? 0
      : parsed;
  }
  
  function percentBetter(
    better: string,
    total: string,
  ) {
    const betterValue =
      numberValue(better);
  
    const totalValue =
      numberValue(total);
  
    if (totalValue === 0) {
      return 0;
    }
  
    return (
      (betterValue / totalValue) *
      100
    );
  }
  
  function totalBetterScore(
    hospital: HospitalRow,
  ) {
    return (
      numberValue(
        hospital[
          'Count of MORT Measures Better'
        ],
      ) +
      numberValue(
        hospital[
          'Count of Safety Measures Better'
        ],
      ) +
      numberValue(
        hospital[
          'Count of READM Measures Better'
        ],
      )
    );
  }
  
  function normalizeZip(value: string) {
    const digits =
      String(value).replace(
        /\D/g,
        '',
      );
  
    if (!digits) {
      return '';
    }
  
    return digits
      .padStart(5, '0')
      .slice(0, 5);
  }
  
  function getRatingColor(
    rating: number,
  ) {
    if (rating === 5) return '#247a5a';
    if (rating === 4) return '#55a36d';
    if (rating === 3) return '#d4a72c';
    if (rating === 2) return '#d97941';
  
    return '#b84a4a';
  }
  
  export function HospitalQualityExplorerFinal() {
    const [hospitals, setHospitals] =
      useState<HospitalRow[]>([]);
  
    const [loading, setLoading] =
      useState(true);
  
    const [activeTab, setActiveTab] =
      useState<TabName>('Explore');
  
    /*
     * Final feedback change:
     * Start with the full United States rather than MA.
     */
    const [
      selectedState,
      setSelectedState,
    ] = useState('All States');
  
    const [
      selectedType,
      setSelectedType,
    ] = useState('All Types');
  
    const [
      searchText,
      setSearchText,
    ] = useState('');
  
    const [
      highlightedRatings,
      setHighlightedRatings,
    ] = useState<number[]>([]);
  
    const [
      selectedHospital,
      setSelectedHospital,
    ] =
      useState<HospitalRow | null>(
        null,
      );
  
    const [
      comparisonHospitals,
      setComparisonHospitals,
    ] = useState<HospitalRow[]>(
      [],
    );
  
    const [
      hoveredHospitalId,
      setHoveredHospitalId,
    ] =
      useState<string | null>(null);
  
    const [
      mapTooltip,
      setMapTooltip,
    ] =
      useState<TooltipData>(null);
  
    const [page, setPage] =
      useState(1);
  
    const pageSize = 10;
  
    useEffect(() => {
      csv(
        `${import.meta.env.BASE_URL}data/hospital-quality/hospital-general-information.csv`,
      )
        .then((rows) => {
          setHospitals(
            rows as unknown as HospitalRow[],
          );
  
          setLoading(false);
        })
        .catch((error) => {
          console.error(
            'Error loading hospital data:',
            error,
          );
  
          setLoading(false);
        });
    }, []);
  
    const states = useMemo(() => {
      return Array.from(
        new Set(
          hospitals
            .map(
              (hospital) =>
                hospital.State,
            )
            .filter(Boolean),
        ),
      ).sort();
    }, [hospitals]);
  
    const hospitalTypes =
      useMemo(() => {
        return Array.from(
          new Set(
            hospitals
              .map(
                (hospital) =>
                  hospital[
                    'Hospital Type'
                  ],
              )
              .filter(Boolean),
          ),
        ).sort();
      }, [hospitals]);
  
    const filteredHospitals =
      useMemo(() => {
        return hospitals
          .filter((hospital) => {
            const rating =
              numberValue(
                hospital[
                  'Hospital overall rating'
                ],
              );
  
            const validRating =
              rating >= 1 &&
              rating <= 5;
  
            const matchesState =
              selectedState ===
                'All States' ||
              hospital.State ===
                selectedState;
  
            const matchesType =
              selectedType ===
                'All Types' ||
              hospital[
                'Hospital Type'
              ] === selectedType;
  
            const search =
              searchText
                .trim()
                .toLowerCase();
  
            const matchesSearch =
              search === '' ||
              hospital[
                'Facility Name'
              ]
                .toLowerCase()
                .includes(search) ||
              hospital[
                'City/Town'
              ]
                .toLowerCase()
                .includes(search);
  
            return (
              validRating &&
              matchesState &&
              matchesType &&
              matchesSearch
            );
          })
          .sort((a, b) => {
            /*
             * First: overall CMS rating.
             */
            const ratingDiff =
              numberValue(
                b[
                  'Hospital overall rating'
                ],
              ) -
              numberValue(
                a[
                  'Hospital overall rating'
                ],
              );
  
            if (ratingDiff !== 0) {
              return ratingDiff;
            }
  
            /*
             * Final feedback change:
             * When ratings tie, rank the hospital
             * with more Better classifications first.
             */
            const betterDiff =
              totalBetterScore(b) -
              totalBetterScore(a);
  
            if (betterDiff !== 0) {
              return betterDiff;
            }
  
            /*
             * Alphabetical becomes the final tie breaker.
             */
            return a[
              'Facility Name'
            ].localeCompare(
              b[
                'Facility Name'
              ],
            );
          });
      }, [
        hospitals,
        selectedState,
        selectedType,
        searchText,
      ]);
  
    useEffect(() => {
      setPage(1);
    }, [
      selectedState,
      selectedType,
      searchText,
    ]);
  
    const totalPages =
      Math.max(
        1,
        Math.ceil(
          filteredHospitals.length /
            pageSize,
        ),
      );
  
    const pageHospitals =
      filteredHospitals.slice(
        (page - 1) *
          pageSize,
        page * pageSize,
      );
  
    const mappedHospitals =
      useMemo(() => {
        const result: MappedHospital[] =
          [];
  
        filteredHospitals.forEach(
          (hospital) => {
            const zip =
              normalizeZip(
                hospital[
                  'ZIP Code'
                ],
              );
  
            if (!zip) {
              return;
            }
  
            const location =
              zipcodes.findCoordinates(
                zip,
              );
  
            if (
              !location ||
              !location.isValid
            ) {
              return;
            }
  
            if (
              !Number.isFinite(
                location.latitude,
              ) ||
              !Number.isFinite(
                location.longitude,
              )
            ) {
              return;
            }
  
            result.push({
              ...hospital,
              latitude:
                location.latitude,
              longitude:
                location.longitude,
            });
          },
        );
  
        return result;
      }, [filteredHospitals]);
  
    function toggleRating(
      rating: number,
    ) {
      setHighlightedRatings(
        (current) => {
          if (
            current.includes(
              rating,
            )
          ) {
            return current.filter(
              (value) =>
                value !== rating,
            );
          }
  
          return [
            ...current,
            rating,
          ];
        },
      );
    }
  
    function ratingMatches(
      hospital: HospitalRow,
    ) {
      if (
        highlightedRatings.length ===
        0
      ) {
        return true;
      }
  
      return highlightedRatings.includes(
        numberValue(
          hospital[
            'Hospital overall rating'
          ],
        ),
      );
    }
  
    function addToComparison(
      hospital: HospitalRow,
    ) {
      setComparisonHospitals(
        (current) => {
          const exists =
            current.some(
              (item) =>
                item[
                  'Facility ID'
                ] ===
                hospital[
                  'Facility ID'
                ],
            );
  
          if (exists) {
            return current;
          }
  
          /*
           * Keep comparison limited to two.
           * Adding a third replaces the oldest selection.
           */
          if (
            current.length >= 2
          ) {
            return [
              current[1],
              hospital,
            ];
          }
  
          return [
            ...current,
            hospital,
          ];
        },
      );
  
      setSelectedHospital(
        hospital,
      );
    }
  
    function removeComparison(
      hospital: HospitalRow,
    ) {
      setComparisonHospitals(
        (current) =>
          current.filter(
            (item) =>
              item[
                'Facility ID'
              ] !==
              hospital[
                'Facility ID'
              ],
          ),
      );
    }
  
    function isComparisonHospital(
      hospital: HospitalRow,
    ) {
      return comparisonHospitals.some(
        (item) =>
          item[
            'Facility ID'
          ] ===
          hospital[
            'Facility ID'
          ],
      );
    }
  
    /*
     * Map sizing
     */
  
    const mapWidth = 900;
    const mapHeight = 520;
  
    const stateFeatures =
      useMemo(() => {
        const topology =
          us as unknown as {
            objects: {
              states: unknown;
            };
          };
  
        const collection =
          feature(
            us as never,
            topology.objects
              .states as never,
          ) as unknown as {
            features: Array<{
              id?: string | number;
              type: string;
              geometry: unknown;
              properties?: Record<
                string,
                unknown
              >;
            }>;
          };
  
        return collection.features;
      }, []);
  
    const visibleStateFeatures =
      useMemo(() => {
        if (
          selectedState ===
          'All States'
        ) {
          return stateFeatures;
        }
  
        const fips =
          STATE_FIPS[
            selectedState
          ];
  
        if (!fips) {
          return stateFeatures;
        }
  
        return stateFeatures.filter(
          (state) =>
            String(state.id)
              .padStart(2, '0') ===
            fips,
        );
      }, [
        selectedState,
        stateFeatures,
      ]);
  
    const projection =
      useMemo(() => {
        const nextProjection =
          geoAlbersUsa();
  
        const geometry = {
          type:
            'FeatureCollection',
          features:
            visibleStateFeatures,
        } as never;
  
        nextProjection.fitExtent(
          [
            [30, 25],
            [
              mapWidth - 30,
              mapHeight - 25,
            ],
          ],
          geometry,
        );
  
        return nextProjection;
      }, [visibleStateFeatures]);
  
    const mapPath =
      useMemo(
        () =>
          geoPath(
            projection,
          ),
        [projection],
      );
  
    /*
     * Ranking chart sizing
     */
  
    const width = 920;
  
    const margin = {
      top: 20,
      right: 115,
      bottom: 50,
      left: 285,
    };
  
    const rowHeight = 46;
  
    const innerWidth =
      width -
      margin.left -
      margin.right;
  
    const innerHeight =
      Math.max(
        pageHospitals.length *
          rowHeight,
        100,
      );
  
    const chartHeight =
      innerHeight +
      margin.top +
      margin.bottom;
  
    const xScale =
      scaleLinear()
        .domain([0, 5])
        .range([
          0,
          innerWidth,
        ]);
  
    const yScale =
      scaleBand()
        .domain(
          pageHospitals.map(
            (hospital) =>
              hospital[
                'Facility ID'
              ],
          ),
        )
        .range([
          0,
          innerHeight,
        ])
        .padding(0.25);
  
    if (loading) {
      return (
        <div
          style={{
            padding: '40px',
          }}
        >
          Loading hospital data...
        </div>
      );
    }
  
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          minHeight: 0,
          alignSelf: 'stretch',
          overflowY: 'auto',
          overflowX: 'hidden',
          background: '#f7f9fc',
          padding: '36px 32px 60px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            maxWidth: '1180px',
            margin: '0 auto',
          }}
        >
          <header
            style={{
              marginBottom: '22px',
            }}
          >
            <h1
              style={{
                fontSize: '36px',
                fontWeight: 800,
                marginBottom: '6px',
              }}
            >
              Hospital Quality Explorer
            </h1>
  
            <p
              style={{
                fontSize: '17px',
                color: '#334155',
                maxWidth: '850px',
                lineHeight: 1.5,
              }}
            >
              Explore hospitals geographically,
              compare two facilities directly,
              or inspect the detailed quality
              profile of an individual hospital.
            </p>
          </header>
  
          {/* TABS */}
  
          <div
            style={{
              display: 'flex',
              gap: '8px',
              marginBottom: '24px',
              borderBottom:
                '1px solid #cbd5e1',
            }}
          >
            {(
              [
                'Explore',
                'Compare',
                'Hospital Profile',
              ] as TabName[]
            ).map((tab) => (
              <button
                key={tab}
                onClick={() =>
                  setActiveTab(tab)
                }
                style={{
                  padding:
                    '11px 18px',
                  border: 'none',
                  borderBottom:
                    activeTab === tab
                      ? '3px solid #334155'
                      : '3px solid transparent',
                  background:
                    'transparent',
                  cursor:
                    'pointer',
                  fontWeight:
                    activeTab === tab
                      ? 700
                      : 500,
                  color:
                    activeTab === tab
                      ? '#111827'
                      : '#64748b',
                }}
              >
                {tab}
  
                {tab ===
                  'Compare' &&
                  comparisonHospitals.length >
                    0 && (
                    <span
                      style={{
                        marginLeft:
                          '6px',
                        display:
                          'inline-flex',
                        alignItems:
                          'center',
                        justifyContent:
                          'center',
                        minWidth:
                          '20px',
                        height:
                          '20px',
                        padding:
                          '0 5px',
                        borderRadius:
                          '10px',
                        background:
                          '#334155',
                        color:
                          'white',
                        fontSize:
                          '11px',
                      }}
                    >
                      {
                        comparisonHospitals.length
                      }
                    </span>
                  )}
              </button>
            ))}
          </div>
  
          {/* EXPLORE */}
  
          {activeTab ===
            'Explore' && (
            <>
              <section
                style={{
                  background: 'white',
                  border:
                    '1px solid #d9e0e8',
                  borderRadius:
                    '10px',
                  padding: '20px',
                  marginBottom:
                    '22px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '18px',
                }}
              >
                <label>
                  <strong>
                    State
                  </strong>
  
                  <div>
                    <select
                      value={
                        selectedState
                      }
                      onChange={(
                        event,
                      ) =>
                        setSelectedState(
                          event
                            .target
                            .value,
                        )
                      }
                      style={{
                        marginTop:
                          '5px',
                        padding: '8px',
                        minWidth:
                          '150px',
                      }}
                    >
                      <option value="All States">
                        All States
                      </option>
  
                      {states.map(
                        (state) => (
                          <option
                            key={
                              state
                            }
                            value={
                              state
                            }
                          >
                            {state}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </label>
  
                <label>
                  <strong>
                    Hospital Type
                  </strong>
  
                  <div>
                    <select
                      value={
                        selectedType
                      }
                      onChange={(
                        event,
                      ) =>
                        setSelectedType(
                          event
                            .target
                            .value,
                        )
                      }
                      style={{
                        marginTop:
                          '5px',
                        padding: '8px',
                        minWidth:
                          '230px',
                      }}
                    >
                      <option value="All Types">
                        All Types
                      </option>
  
                      {hospitalTypes.map(
                        (type) => (
                          <option
                            key={
                              type
                            }
                            value={
                              type
                            }
                          >
                            {type}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </label>
  
                <label>
                  <strong>
                    Search
                  </strong>
  
                  <div>
                    <input
                      value={
                        searchText
                      }
                      onChange={(
                        event,
                      ) =>
                        setSearchText(
                          event
                            .target
                            .value,
                        )
                      }
                      placeholder="Hospital or city"
                      style={{
                        marginTop:
                          '5px',
                        padding: '8px',
                        minWidth:
                          '230px',
                      }}
                    />
                  </div>
                </label>
              </section>
  
              <section
                style={{
                  background: 'white',
                  border:
                    '1px solid #d9e0e8',
                  borderRadius:
                    '10px',
                  padding: '20px',
                  marginBottom:
                    '22px',
                }}
              >
                <h2
                  style={{
                    fontSize:
                      '20px',
                    marginBottom:
                      '5px',
                  }}
                >
                  CMS Rating
                </h2>
  
                <p
                  style={{
                    color:
                      '#64748b',
                    fontSize:
                      '14px',
                    marginBottom:
                      '14px',
                  }}
                >
                  Click ratings to
                  emphasize matching
                  hospitals.
                </p>
  
                <div
                  style={{
                    display:
                      'flex',
                    flexWrap:
                      'wrap',
                    gap:
                      '10px',
                  }}
                >
                  {[5, 4, 3, 2, 1].map(
                    (rating) => {
                      const selected =
                        highlightedRatings.includes(
                          rating,
                        );
  
                      const faded =
                        highlightedRatings.length >
                          0 &&
                        !selected;
  
                      return (
                        <button
                          key={
                            rating
                          }
                          onClick={() =>
                            toggleRating(
                              rating,
                            )
                          }
                          style={{
                            display:
                              'flex',
                            gap:
                              '7px',
                            alignItems:
                              'center',
                            padding:
                              '8px 12px',
                            background:
                              selected
                                ? '#eef2f7'
                                : 'white',
                            border:
                              selected
                                ? '2px solid #334155'
                                : '1px solid #cbd5e1',
                            borderRadius:
                              '6px',
                            cursor:
                              'pointer',
                            opacity:
                              faded
                                ? 0.4
                                : 1,
                          }}
                        >
                          <span
                            style={{
                              width:
                                '14px',
                              height:
                                '14px',
                              borderRadius:
                                '3px',
                              background:
                                getRatingColor(
                                  rating,
                                ),
                            }}
                          />
  
                          {rating} Star
                        </button>
                      );
                    },
                  )}
  
                  {highlightedRatings.length >
                    0 && (
                    <button
                      onClick={() =>
                        setHighlightedRatings(
                          [],
                        )
                      }
                      style={{
                        padding:
                          '8px 12px',
                      }}
                    >
                      Show All
                    </button>
                  )}
                </div>
              </section>
  
              {/* MAP */}
  
              <section
                style={{
                  background: 'white',
                  border:
                    '1px solid #d9e0e8',
                  borderRadius:
                    '10px',
                  padding: '22px',
                  marginBottom:
                    '22px',
                }}
              >
                <h2>
                  Hospital Map
                </h2>
  
                <p
                  style={{
                    color:
                      '#64748b',
                    fontSize:
                      '14px',
                  }}
                >
                  Hover to inspect a
                  hospital. Click a
                  hospital to open
                  its full quality
                  profile.
                </p>
  
                <p
                  style={{
                    color:
                      '#94a3b8',
                    fontSize:
                      '12px',
                  }}
                >
                  Locations use
                  approximate ZIP-code
                  centroids.
                </p>
  
                <div
                  style={{
                    position:
                      'relative',
                    marginTop:
                      '14px',
                  }}
                >
                  <svg
                    viewBox={`0 0 ${mapWidth} ${mapHeight}`}
                    style={{
                      width: '100%',
                      maxWidth:
                        `${mapWidth}px`,
                      display:
                        'block',
                      margin:
                        '0 auto',
                    }}
                  >
                    {visibleStateFeatures.map(
                      (
                        state,
                        index,
                      ) => {
                        const path =
                          mapPath(
                            state as never,
                          );
  
                        if (!path) {
                          return null;
                        }
  
                        return (
                          <path
                            key={
                              String(
                                state.id ??
                                  index,
                              )
                            }
                            d={path}
                            fill="#edf1f5"
                            stroke="#94a3b8"
                          />
                        );
                      },
                    )}
  
                    {mappedHospitals.map(
                      (hospital) => {
                        const point =
                          projection([
                            hospital.longitude,
                            hospital.latitude,
                          ]);
  
                        if (!point) {
                          return null;
                        }
  
                        const [x, y] =
                          point;
  
                        const rating =
                          numberValue(
                            hospital[
                              'Hospital overall rating'
                            ],
                          );
  
                        const matches =
                          ratingMatches(
                            hospital,
                          );
  
                        const hovered =
                          hoveredHospitalId ===
                          hospital[
                            'Facility ID'
                          ];
  
                        const comparing =
                          isComparisonHospital(
                            hospital,
                          );
  
                        return (
                          <circle
                            key={
                              hospital[
                                'Facility ID'
                              ]
                            }
                            cx={x}
                            cy={y}
                            r={
                              comparing
                                ? 8
                                : hovered
                                  ? 7
                                  : 5
                            }
                            fill={getRatingColor(
                              rating,
                            )}
                            stroke={
                              comparing
                                ? '#111827'
                                : 'white'
                            }
                            strokeWidth={
                              comparing
                                ? 3
                                : 1
                            }
                            opacity={
                              matches
                                ? 0.88
                                : 0.08
                            }
                            style={{
                              cursor:
                                'pointer',
                            }}
                            onMouseEnter={(
                              event,
                            ) => {
                              setHoveredHospitalId(
                                hospital[
                                  'Facility ID'
                                ],
                              );
  
                              const bounds =
                                event.currentTarget.ownerSVGElement?.getBoundingClientRect();
  
                              if (
                                bounds
                              ) {
                                setMapTooltip(
                                  {
                                    x:
                                      x *
                                      (bounds.width /
                                        mapWidth),
                                    y:
                                      y *
                                      (bounds.height /
                                        mapHeight),
                                    hospital,
                                  },
                                );
                              }
                            }}
                            onMouseLeave={() => {
                              setHoveredHospitalId(
                                null,
                              );
  
                              setMapTooltip(
                                null,
                              );
                            }}
                            /*
                             * Final feedback change:
                             * Map click now opens the profile
                             * instead of jumping to Compare.
                             */
                            onClick={() => {
                              setSelectedHospital(
                                hospital,
                              );
  
                              setActiveTab(
                                'Hospital Profile',
                              );
                            }}
                          />
                        );
                      },
                    )}
                  </svg>
  
                  {mapTooltip && (
                    <div
                      style={{
                        position:
                          'absolute',
                        left:
                          mapTooltip.x,
                        top:
                          mapTooltip.y -
                          100,
                        transform:
                          'translateX(-50%)',
                        background:
                          '#111827',
                        color:
                          'white',
                        padding:
                          '10px 12px',
                        borderRadius:
                          '7px',
                        fontSize:
                          '13px',
                        pointerEvents:
                          'none',
                        zIndex:
                          10,
                      }}
                    >
                      <strong>
                        {
                          mapTooltip
                            .hospital[
                            'Facility Name'
                          ]
                        }
                      </strong>
  
                      <br />
  
                      {
                        mapTooltip
                          .hospital[
                          'City/Town'
                        ]
                      }
                      ,{' '}
                      {
                        mapTooltip
                          .hospital
                          .State
                      }
  
                      <br />
  
                      Rating:{' '}
                      {
                        mapTooltip
                          .hospital[
                          'Hospital overall rating'
                        ]
                      }
                      /5
                    </div>
                  )}
                </div>
              </section>
  
              {/* RANKING */}
  
              <section
                style={{
                  background: 'white',
                  border:
                    '1px solid #d9e0e8',
                  borderRadius:
                    '10px',
                  padding: '22px',
                }}
              >
                <h2>
                  Hospital Ranking
                </h2>
  
                <p
                  style={{
                    color:
                      '#64748b',
                    fontSize:
                      '14px',
                    marginBottom:
                      '4px',
                  }}
                >
                  Hospitals are ranked
                  first by CMS rating.
                  Ties are broken by
                  the total number of
                  mortality, safety,
                  and readmission
                  measures classified
                  as Better.
                </p>
  
                <p
                  style={{
                    color:
                      '#94a3b8',
                    fontSize:
                      '12px',
                  }}
                >
                  Select Compare to add
                  up to two hospitals.
                  You will stay on
                  Explore while making
                  your selections.
                </p>
  
                <div
                  style={{
                    width:
                      `${width}px`,
                    maxWidth:
                      '100%',
                    marginTop:
                      '14px',
                  }}
                >
                  <svg
                    width={width}
                    height={
                      chartHeight
                    }
                  >
                    <g
                      transform={`translate(${margin.left}, ${margin.top})`}
                    >
                      {[1, 2, 3, 4, 5].map(
                        (tick) => (
                          <g
                            key={
                              tick
                            }
                            transform={`translate(${xScale(
                              tick,
                            )}, 0)`}
                          >
                            <line
                              y1={0}
                              y2={
                                innerHeight
                              }
                              stroke="#e5e7eb"
                            />
  
                            <text
                              y={
                                innerHeight +
                                28
                              }
                              textAnchor="middle"
                              fontSize={
                                12
                              }
                            >
                              {tick}
                            </text>
                          </g>
                        ),
                      )}
  
                      {pageHospitals.map(
                        (
                          hospital,
                        ) => {
                          const rating =
                            numberValue(
                              hospital[
                                'Hospital overall rating'
                              ],
                            );
  
                          const y =
                            yScale(
                              hospital[
                                'Facility ID'
                              ],
                            ) ??
                            0;
  
                          const matches =
                            ratingMatches(
                              hospital,
                            );
  
                          const comparing =
                            isComparisonHospital(
                              hospital,
                            );
  
                          return (
                            <g
                              key={
                                hospital[
                                  'Facility ID'
                                ]
                              }
                            >
                              <text
                                x={-12}
                                y={
                                  y +
                                  yScale.bandwidth() /
                                    2 +
                                  4
                                }
                                textAnchor="end"
                                fontSize={
                                  12
                                }
                                opacity={
                                  matches
                                    ? 1
                                    : 0.25
                                }
                              >
                                {
                                  hospital[
                                    'Facility Name'
                                  ]
                                }
                              </text>
  
                              <rect
                                x={0}
                                y={y}
                                width={xScale(
                                  rating,
                                )}
                                height={
                                  yScale.bandwidth()
                                }
                                fill={getRatingColor(
                                  rating,
                                )}
                                opacity={
                                  matches
                                    ? 0.85
                                    : 0.1
                                }
                                stroke={
                                  comparing
                                    ? '#111827'
                                    : 'none'
                                }
                                strokeWidth={
                                  comparing
                                    ? 3
                                    : 0
                                }
                                rx={3}
                              />
  
                              <text
                                x={
                                  xScale(
                                    rating,
                                  ) +
                                  8
                                }
                                y={
                                  y +
                                  yScale.bandwidth() /
                                    2 +
                                  4
                                }
                                fontSize={
                                  12
                                }
                              >
                                {rating}
                                /5
                              </text>
  
                              <foreignObject
                                x={
                                  innerWidth +
                                  45
                                }
                                y={y}
                                width={
                                  80
                                }
                                height={
                                  yScale.bandwidth()
                                }
                              >
                                <button
                                  /*
                                   * Final feedback change:
                                   * Do NOT switch to Compare here.
                                   */
                                  onClick={() =>
                                    addToComparison(
                                      hospital,
                                    )
                                  }
                                  disabled={
                                    comparing
                                  }
                                  style={{
                                    width:
                                      '72px',
                                    height:
                                      '28px',
                                    fontSize:
                                      '11px',
                                    cursor:
                                      comparing
                                        ? 'default'
                                        : 'pointer',
                                  }}
                                >
                                  {comparing
                                    ? 'Added'
                                    : 'Compare'}
                                </button>
                              </foreignObject>
                            </g>
                          );
                        },
                      )}
                    </g>
                  </svg>
                </div>
  
                <div
                  style={{
                    display: 'flex',
                    justifyContent:
                      'center',
                    alignItems:
                      'center',
                    gap: '14px',
                  }}
                >
                  <button
                    disabled={
                      page === 1
                    }
                    onClick={() =>
                      setPage(
                        (current) =>
                          Math.max(
                            1,
                            current -
                              1,
                          ),
                      )
                    }
                  >
                    Previous
                  </button>
  
                  <strong>
                    Page {page} of{' '}
                    {totalPages}
                  </strong>
  
                  <button
                    disabled={
                      page ===
                      totalPages
                    }
                    onClick={() =>
                      setPage(
                        (current) =>
                          Math.min(
                            totalPages,
                            current +
                              1,
                          ),
                      )
                    }
                  >
                    Next
                  </button>
                </div>
  
                {comparisonHospitals.length >
                  0 && (
                  <div
                    style={{
                      marginTop:
                        '22px',
                      display:
                        'flex',
                      justifyContent:
                        'center',
                    }}
                  >
                    <button
                      onClick={() =>
                        setActiveTab(
                          'Compare',
                        )
                      }
                      style={{
                        padding:
                          '10px 16px',
                        fontWeight:
                          700,
                        cursor:
                          'pointer',
                      }}
                    >
                      View Comparison (
                      {
                        comparisonHospitals.length
                      }
                      /2)
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
  
          {/* COMPARE */}
  
          {activeTab ===
            'Compare' && (
            <CompareTab
              hospitals={
                comparisonHospitals
              }
              removeComparison={
                removeComparison
              }
              clearComparison={() =>
                setComparisonHospitals(
                  [],
                )
              }
              openProfile={(
                hospital,
              ) => {
                setSelectedHospital(
                  hospital,
                );
  
                setActiveTab(
                  'Hospital Profile',
                );
              }}
              returnToExplore={() =>
                setActiveTab(
                  'Explore',
                )
              }
            />
          )}
  
          {/* PROFILE */}
  
          {activeTab ===
            'Hospital Profile' && (
            <ProfileTab
              hospitals={
                filteredHospitals
              }
              selectedHospital={
                selectedHospital
              }
              setSelectedHospital={
                setSelectedHospital
              }
              addToComparison={
                addToComparison
              }
              isComparisonHospital={
                isComparisonHospital
              }
              openComparison={() =>
                setActiveTab(
                  'Compare',
                )
              }
            />
          )}
        </div>
      </div>
    );
  }
  
  /* =========================================================
     COMPARE
     ========================================================= */
  
  function CompareTab({
    hospitals,
    removeComparison,
    clearComparison,
    openProfile,
    returnToExplore,
  }: {
    hospitals: HospitalRow[];
    removeComparison: (
      hospital: HospitalRow,
    ) => void;
    clearComparison: () => void;
    openProfile: (
      hospital: HospitalRow,
    ) => void;
    returnToExplore: () => void;
  }) {
    return (
      <section
        style={{
          background: 'white',
          border:
            '1px solid #d9e0e8',
          borderRadius: '10px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent:
              'space-between',
            gap: '16px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2>
              Compare Hospitals
            </h2>
  
            <p
              style={{
                color: '#64748b',
                fontSize: '14px',
              }}
            >
              Select up to two
              hospitals from Explore
              and compare their
              quality measures
              directly.
            </p>
          </div>
  
          <div
            style={{
              display: 'flex',
              gap: '8px',
            }}
          >
            <button
              onClick={
                returnToExplore
              }
            >
              Back to Explore
            </button>
  
            {hospitals.length >
              0 && (
              <button
                onClick={
                  clearComparison
                }
              >
                Clear Comparison
              </button>
            )}
          </div>
        </div>
  
        {hospitals.length ===
          0 && (
          <div
            style={{
              marginTop: '25px',
              padding: '30px',
              background:
                '#f8fafc',
              textAlign:
                'center',
              color:
                '#64748b',
              borderRadius:
                '8px',
            }}
          >
            No hospitals selected
            yet. Return to Explore
            and use the Compare
            buttons in the ranked
            hospital list.
          </div>
        )}
  
        {hospitals.length ===
          1 && (
          <div
            style={{
              marginTop: '20px',
            }}
          >
            <HospitalComparisonCard
              hospital={
                hospitals[0]
              }
              remove={() =>
                removeComparison(
                  hospitals[0],
                )
              }
              openProfile={() =>
                openProfile(
                  hospitals[0],
                )
              }
            />
  
            <p
              style={{
                color: '#64748b',
                marginTop:
                  '16px',
              }}
            >
              One hospital is
              selected. Return to
              Explore and choose one
              more hospital to create
              a side-by-side
              comparison.
            </p>
          </div>
        )}
  
        {hospitals.length ===
          2 && (
          <div
            style={{
              marginTop: '22px',
            }}
          >
            <div
              style={{
                display:
                  'grid',
                gridTemplateColumns:
                  '180px 1fr 1fr',
                gap: '14px',
                alignItems:
                  'start',
              }}
            >
              <div />
  
              {hospitals.map(
                (hospital) => (
                  <div
                    key={
                      hospital[
                        'Facility ID'
                      ]
                    }
                  >
                    <strong>
                      {
                        hospital[
                          'Facility Name'
                        ]
                      }
                    </strong>
  
                    <div
                      style={{
                        fontSize:
                          '12px',
                        color:
                          '#64748b',
                      }}
                    >
                      {
                        hospital[
                          'City/Town'
                        ]
                      }
                      ,{' '}
                      {
                        hospital.State
                      }
                    </div>
  
                    <button
                      onClick={() =>
                        openProfile(
                          hospital,
                        )
                      }
                      style={{
                        marginTop:
                          '8px',
                      }}
                    >
                      View Profile
                    </button>
                  </div>
                ),
              )}
  
              <MetricRow
                label="CMS Rating"
                values={hospitals.map(
                  (hospital) =>
                    numberValue(
                      hospital[
                        'Hospital overall rating'
                      ],
                    ),
                )}
                max={5}
                suffix="/5"
              />
  
              <MetricRow
                label="Mortality Better"
                values={hospitals.map(
                  (hospital) =>
                    percentBetter(
                      hospital[
                        'Count of MORT Measures Better'
                      ],
                      hospital[
                        'Count of Facility MORT Measures'
                      ],
                    ),
                )}
                max={100}
                suffix="%"
              />
  
              <MetricRow
                label="Safety Better"
                values={hospitals.map(
                  (hospital) =>
                    percentBetter(
                      hospital[
                        'Count of Safety Measures Better'
                      ],
                      hospital[
                        'Count of Facility Safety Measures'
                      ],
                    ),
                )}
                max={100}
                suffix="%"
              />
  
              <MetricRow
                label="Readmission Better"
                values={hospitals.map(
                  (hospital) =>
                    percentBetter(
                      hospital[
                        'Count of READM Measures Better'
                      ],
                      hospital[
                        'Count of Facility READM Measures'
                      ],
                    ),
                )}
                max={100}
                suffix="%"
              />
            </div>
  
            <div
              style={{
                display:
                  'flex',
                flexWrap:
                  'wrap',
                gap: '10px',
                marginTop:
                  '25px',
              }}
            >
              {hospitals.map(
                (hospital) => (
                  <button
                    key={
                      hospital[
                        'Facility ID'
                      ]
                    }
                    onClick={() =>
                      removeComparison(
                        hospital,
                      )
                    }
                  >
                    Remove{' '}
                    {
                      hospital[
                        'Facility Name'
                      ]
                    }
                  </button>
                ),
              )}
            </div>
          </div>
        )}
      </section>
    );
  }
  
  function HospitalComparisonCard({
    hospital,
    remove,
    openProfile,
  }: {
    hospital: HospitalRow;
    remove: () => void;
    openProfile: () => void;
  }) {
    return (
      <div
        style={{
          padding: '20px',
          border:
            '1px solid #d9e0e8',
          borderRadius: '8px',
        }}
      >
        <h3>
          {
            hospital[
              'Facility Name'
            ]
          }
        </h3>
  
        <p
          style={{
            color: '#64748b',
          }}
        >
          {
            hospital[
              'City/Town'
            ]
          }
          , {hospital.State}
        </p>
  
        <p>
          CMS Rating:{' '}
          <strong>
            {
              hospital[
                'Hospital overall rating'
              ]
            }
            /5
          </strong>
        </p>
  
        <div
          style={{
            display: 'flex',
            gap: '10px',
          }}
        >
          <button
            onClick={
              openProfile
            }
          >
            View Profile
          </button>
  
          <button
            onClick={remove}
          >
            Remove
          </button>
        </div>
      </div>
    );
  }
  
  function MetricRow({
    label,
    values,
    max,
    suffix,
  }: {
    label: string;
    values: number[];
    max: number;
    suffix: string;
  }) {
    return (
      <>
        <div
          style={{
            fontWeight: 700,
          }}
        >
          {label}
        </div>
  
        {values.map(
          (
            value,
            index,
          ) => (
            <div
              key={
                index
              }
            >
              <strong>
                {value.toFixed(
                  1,
                )}
                {suffix}
              </strong>
  
              <div
                style={{
                  height:
                    '10px',
                  background:
                    '#e5e7eb',
                  marginTop:
                    '5px',
                  borderRadius:
                    '5px',
                }}
              >
                <div
                  style={{
                    height:
                      '100%',
                    width:
                      `${Math.min(
                        100,
                        (value /
                          max) *
                          100,
                      )}%`,
                    background:
                      '#247a5a',
                    borderRadius:
                      '5px',
                  }}
                />
              </div>
            </div>
          ),
        )}
      </>
    );
  }
  
  /* =========================================================
     PROFILE
     ========================================================= */
  
  function ProfileTab({
    hospitals,
    selectedHospital,
    setSelectedHospital,
    addToComparison,
    isComparisonHospital,
    openComparison,
  }: {
    hospitals: HospitalRow[];
    selectedHospital:
      | HospitalRow
      | null;
    setSelectedHospital: (
      hospital: HospitalRow,
    ) => void;
    addToComparison: (
      hospital: HospitalRow,
    ) => void;
    isComparisonHospital: (
      hospital: HospitalRow,
    ) => boolean;
    openComparison: () => void;
  }) {
    const hospital =
      selectedHospital ??
      hospitals[0] ??
      null;
  
    if (!hospital) {
      return (
        <section
          style={{
            background:
              'white',
            padding:
              '24px',
            borderRadius:
              '10px',
          }}
        >
          No hospital available.
        </section>
      );
    }
  
    const alreadyComparing =
      isComparisonHospital(
        hospital,
      );
  
    const profileRows = [
      {
        label: 'Mortality',
        total: numberValue(
          hospital[
            'Count of Facility MORT Measures'
          ],
        ),
        better: numberValue(
          hospital[
            'Count of MORT Measures Better'
          ],
        ),
        same: numberValue(
          hospital[
            'Count of MORT Measures No Different'
          ],
        ),
        worse: numberValue(
          hospital[
            'Count of MORT Measures Worse'
          ],
        ),
        explanation:
          'Mortality measures summarize selected outcomes related to patient deaths. Better means CMS classified a measure as performing better than its comparison benchmark.',
      },
      {
        label: 'Safety',
        total: numberValue(
          hospital[
            'Count of Facility Safety Measures'
          ],
        ),
        better: numberValue(
          hospital[
            'Count of Safety Measures Better'
          ],
        ),
        same: numberValue(
          hospital[
            'Count of Safety Measures No Different'
          ],
        ),
        worse: numberValue(
          hospital[
            'Count of Safety Measures Worse'
          ],
        ),
        explanation:
          'Safety measures summarize selected patient-safety outcomes. Better and worse indicate performance relative to CMS comparison benchmarks.',
      },
      {
        label: 'Readmission',
        total: numberValue(
          hospital[
            'Count of Facility READM Measures'
          ],
        ),
        better: numberValue(
          hospital[
            'Count of READM Measures Better'
          ],
        ),
        same: numberValue(
          hospital[
            'Count of READM Measures No Different'
          ],
        ),
        worse: numberValue(
          hospital[
            'Count of READM Measures Worse'
          ],
        ),
        explanation:
          'Readmission measures look at whether patients return to the hospital after discharge for selected conditions.',
      },
    ];
  
    return (
      <section
        style={{
          background: 'white',
          border:
            '1px solid #d9e0e8',
          borderRadius: '10px',
          padding: '24px',
        }}
      >
        <h2>
          Hospital Profile
        </h2>
  
        <p
          style={{
            color: '#64748b',
            fontSize: '14px',
          }}
        >
          Inspect the reported
          quality measures for one
          hospital before deciding
          whether to compare it with
          another facility.
        </p>
  
        <select
          value={
            hospital[
              'Facility ID'
            ]
          }
          onChange={(event) => {
            const selected =
              hospitals.find(
                (item) =>
                  item[
                    'Facility ID'
                  ] ===
                  event.target
                    .value,
              );
  
            if (selected) {
              setSelectedHospital(
                selected,
              );
            }
          }}
          style={{
            padding: '9px',
            minWidth:
              '360px',
            maxWidth:
              '100%',
            marginTop:
              '12px',
          }}
        >
          {hospitals.map(
            (item) => (
              <option
                key={
                  item[
                    'Facility ID'
                  ]
                }
                value={
                  item[
                    'Facility ID'
                  ]
                }
              >
                {
                  item[
                    'Facility Name'
                  ]
                }{' '}
                —{' '}
                {
                  item[
                    'City/Town'
                  ]
                }
                , {item.State}
              </option>
            ),
          )}
        </select>
  
        <div
          style={{
            marginTop:
              '22px',
            padding:
              '18px',
            background:
              '#f8fafc',
            borderRadius:
              '8px',
            display:
              'flex',
            justifyContent:
              'space-between',
            alignItems:
              'center',
            gap:
              '16px',
            flexWrap:
              'wrap',
          }}
        >
          <div>
            <h3
              style={{
                marginBottom:
                  '4px',
              }}
            >
              {
                hospital[
                  'Facility Name'
                ]
              }
            </h3>
  
            <div
              style={{
                color:
                  '#64748b',
              }}
            >
              {
                hospital[
                  'City/Town'
                ]
              }
              , {hospital.State}
            </div>
  
            <div
              style={{
                marginTop:
                  '6px',
                fontWeight:
                  700,
              }}
            >
              CMS Rating:{' '}
              {
                hospital[
                  'Hospital overall rating'
                ]
              }
              /5
            </div>
  
            <div
              style={{
                marginTop:
                  '4px',
                color:
                  '#64748b',
                fontSize:
                  '13px',
              }}
            >
              {
                hospital[
                  'Hospital Type'
                ]
              }
            </div>
          </div>
  
          <div
            style={{
              display:
                'flex',
              gap:
                '8px',
              flexWrap:
                'wrap',
            }}
          >
            <button
              disabled={
                alreadyComparing
              }
              onClick={() =>
                addToComparison(
                  hospital,
                )
              }
              style={{
                padding:
                  '9px 13px',
                fontWeight:
                  600,
                cursor:
                  alreadyComparing
                    ? 'default'
                    : 'pointer',
              }}
            >
              {alreadyComparing
                ? 'Added to Compare'
                : 'Add to Compare'}
            </button>
  
            {alreadyComparing && (
              <button
                onClick={
                  openComparison
                }
                style={{
                  padding:
                    '9px 13px',
                }}
              >
                View Compare
              </button>
            )}
          </div>
        </div>
  
        {/* LEGEND */}
  
        <div
          style={{
            display:
              'flex',
            flexWrap:
              'wrap',
            gap:
              '14px',
            marginTop:
              '22px',
            marginBottom:
              '8px',
            fontSize:
              '13px',
          }}
        >
          <LegendBox
            color="#24975a"
            label="Better"
          />
  
          <LegendBox
            color="#bfc4c9"
            label="No different"
          />
  
          <LegendBox
            color="#d93a31"
            label="Worse"
          />
  
          <LegendBox
            color="#e5e7eb"
            label="Unclassified / unavailable"
            border
          />
        </div>
  
        <p
          style={{
            color:
              '#64748b',
            fontSize:
              '13px',
            marginBottom:
              '26px',
          }}
        >
          Each square below
          represents one reported
          quality measure. This makes
          both the classification and
          the amount of data behind
          each category visible.
        </p>
  
        {/* PER-MEASURE SQUARES */}
  
        {profileRows.map(
          (row) => (
            <MeasureSquareRow
              key={
                row.label
              }
              label={
                row.label
              }
              total={
                row.total
              }
              better={
                row.better
              }
              same={
                row.same
              }
              worse={
                row.worse
              }
              explanation={
                row.explanation
              }
            />
          ),
        )}
  
        <div
          style={{
            marginTop:
              '24px',
            padding:
              '14px 16px',
            background:
              '#f8fafc',
            color:
              '#64748b',
            fontSize:
              '13px',
            lineHeight:
              1.5,
            borderRadius:
              '7px',
          }}
        >
          A value of zero means
          that zero reported
          measures were classified
          in that category. This is
          different from data being
          unavailable or no measures
          being reported.
        </div>
      </section>
    );
  }
  
  /* =========================================================
     PROFILE MEASURE SQUARES
     ========================================================= */
  
  function MeasureSquareRow({
    label,
    total,
    better,
    same,
    worse,
    explanation,
  }: {
    label: string;
    total: number;
    better: number;
    same: number;
    worse: number;
    explanation: string;
  }) {
    const classified =
      better +
      same +
      worse;
  
    /*
     * In case classifications add to
     * more than the reported count,
     * preserve every classification.
     */
    const displayedTotal =
      Math.max(
        total,
        classified,
      );
  
    const unclassified =
      Math.max(
        0,
        displayedTotal -
          classified,
      );
  
    const denominator =
      displayedTotal > 0
        ? displayedTotal
        : 1;
  
    const betterPct =
      (better /
        denominator) *
      100;
  
    const samePct =
      (same /
        denominator) *
      100;
  
    const worsePct =
      (worse /
        denominator) *
      100;
  
    const squares: Array<{
      label: string;
      color: string;
    }> = [];
  
    for (
      let index = 0;
      index < better;
      index += 1
    ) {
      squares.push({
        label: 'Better',
        color: '#24975a',
      });
    }
  
    for (
      let index = 0;
      index < same;
      index += 1
    ) {
      squares.push({
        label: 'No different',
        color: '#bfc4c9',
      });
    }
  
    for (
      let index = 0;
      index < worse;
      index += 1
    ) {
      squares.push({
        label: 'Worse',
        color: '#d93a31',
      });
    }
  
    for (
      let index = 0;
      index < unclassified;
      index += 1
    ) {
      squares.push({
        label:
          'Unclassified or unavailable',
        color: '#e5e7eb',
      });
    }
  
    return (
      <div
        style={{
          marginBottom:
            '32px',
          paddingBottom:
            '26px',
          borderBottom:
            '1px solid #eef2f7',
        }}
      >
        <div
          style={{
            display:
              'flex',
            justifyContent:
              'space-between',
            alignItems:
              'flex-start',
            gap: '20px',
            flexWrap:
              'wrap',
          }}
        >
          <div>
            <strong
              style={{
                fontSize:
                  '16px',
              }}
            >
              {label}
            </strong>
  
            <div
              style={{
                color:
                  '#64748b',
                fontSize:
                  '12px',
                marginTop:
                  '3px',
              }}
            >
              {displayedTotal}{' '}
              reported{' '}
              {displayedTotal ===
              1
                ? 'measure'
                : 'measures'}
            </div>
          </div>
  
          <span
            title={
              explanation
            }
            style={{
              cursor:
                'help',
              color:
                '#64748b',
              fontSize:
                '13px',
            }}
          >
            ⓘ What does this mean?
          </span>
        </div>
  
        {displayedTotal >
        0 ? (
          <>
            <div
              style={{
                display:
                  'flex',
                flexWrap:
                  'wrap',
                gap:
                  '7px',
                marginTop:
                  '14px',
                marginBottom:
                  '12px',
              }}
            >
              {squares.map(
                (
                  square,
                  index,
                ) => (
                  <div
                    key={
                      index
                    }
                    title={`Measure ${
                      index + 1
                    }: ${
                      square.label
                    }`}
                    style={{
                      width:
                        '24px',
                      height:
                        '24px',
                      background:
                        square.color,
                      border:
                        square.label ===
                        'Unclassified or unavailable'
                          ? '1px solid #cbd5e1'
                          : '1px solid transparent',
                      borderRadius:
                        '4px',
                    }}
                  />
                ),
              )}
            </div>
  
            <div
              style={{
                display:
                  'flex',
                flexWrap:
                  'wrap',
                gap:
                  '16px',
                color:
                  '#64748b',
                fontSize:
                  '12px',
              }}
            >
              <span>
                Better: {better}{' '}
                (
                {betterPct.toFixed(
                  1,
                )}
                %)
              </span>
  
              <span>
                No different:{' '}
                {same} (
                {samePct.toFixed(
                  1,
                )}
                %)
              </span>
  
              <span>
                Worse: {worse}{' '}
                (
                {worsePct.toFixed(
                  1,
                )}
                %)
              </span>
  
              {unclassified >
                0 && (
                <span>
                  Unclassified:{' '}
                  {unclassified}
                </span>
              )}
            </div>
          </>
        ) : (
          <div
            style={{
              marginTop:
                '12px',
              padding:
                '12px',
              background:
                '#f8fafc',
              color:
                '#64748b',
              fontSize:
                '13px',
              borderRadius:
                '6px',
            }}
          >
            No reported measures
            are available for this
            category.
          </div>
        )}
      </div>
    );
  }
  
  function LegendBox({
    color,
    label,
    border = false,
  }: {
    color: string;
    label: string;
    border?: boolean;
  }) {
    return (
      <div
        style={{
          display: 'flex',
          gap: '6px',
          alignItems:
            'center',
        }}
      >
        <span
          style={{
            width: '14px',
            height: '14px',
            background: color,
            borderRadius:
              '2px',
            border: border
              ? '1px solid #cbd5e1'
              : 'none',
          }}
        />
  
        {label}
      </div>
    );
  }