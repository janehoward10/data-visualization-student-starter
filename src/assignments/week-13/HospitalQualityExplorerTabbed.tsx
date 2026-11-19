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
  
  export function HospitalQualityExplorerTabbed() {
    const [hospitals, setHospitals] =
      useState<HospitalRow[]>([]);
  
    const [loading, setLoading] =
      useState(true);
  
    const [activeTab, setActiveTab] =
      useState<TabName>('Explore');
  
    const [
      selectedState,
      setSelectedState,
    ] = useState('MA');
  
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
                  hospital to add it to
                  the comparison tool.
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
                                ? 9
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
                                ? 0.9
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
                            onClick={() => {
                              addToComparison(
                                hospital,
                              );
  
                              setActiveTab(
                                'Compare',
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
                  }}
                >
                  Use Compare to add a
                  hospital to the
                  comparison tab.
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
                                  onClick={() => {
                                    addToComparison(
                                      hospital,
                                    );
  
                                    setActiveTab(
                                      'Compare',
                                    );
                                  }}
                                  style={{
                                    width:
                                      '72px',
                                    height:
                                      '28px',
                                    fontSize:
                                      '11px',
                                    cursor:
                                      'pointer',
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
            />
          )}
        </div>
      </div>
    );
  }
  
  function CompareTab({
    hospitals,
    removeComparison,
    clearComparison,
    openProfile,
  }: {
    hospitals: HospitalRow[];
    removeComparison: (
      hospital: HospitalRow,
    ) => void;
    clearComparison: () => void;
    openProfile: (
      hospital: HospitalRow,
    ) => void;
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
              Select two hospitals
              from the Explore tab
              to compare their
              quality measures
              directly.
            </p>
          </div>
  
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
            and click hospitals on
            the map or use the
            Compare buttons.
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
              Select one more
              hospital to create a
              side-by-side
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
  
  function ProfileTab({
    hospitals,
    selectedHospital,
    setSelectedHospital,
  }: {
    hospitals: HospitalRow[];
    selectedHospital:
      | HospitalRow
      | null;
    setSelectedHospital: (
      hospital: HospitalRow,
    ) => void;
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
          Detailed benchmark
          performance for one
          hospital.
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
          }}
        >
          <h3>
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
        </div>
  
        <div
          style={{
            display:
              'flex',
            gap:
              '14px',
            marginTop:
              '22px',
            marginBottom:
              '20px',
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
        </div>
  
        {profileRows.map(
          (row) => {
            const denominator =
              Math.max(
                row.total,
                row.better +
                  row.same +
                  row.worse,
                1,
              );
  
            const betterPct =
              (row.better /
                denominator) *
              100;
  
            const samePct =
              (row.same /
                denominator) *
              100;
  
            const worsePct =
              (row.worse /
                denominator) *
              100;
  
            return (
              <div
                key={
                  row.label
                }
                style={{
                  marginBottom:
                    '28px',
                }}
              >
                <div
                  style={{
                    display:
                      'flex',
                    justifyContent:
                      'space-between',
                    gap: '20px',
                  }}
                >
                  <strong>
                    {row.label}
                  </strong>
  
                  <span
                    title={
                      row.explanation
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
                    ⓘ What does this
                    mean?
                  </span>
                </div>
  
                <div
                  style={{
                    height:
                      '28px',
                    display:
                      'flex',
                    marginTop:
                      '8px',
                    background:
                      '#e5e7eb',
                    borderRadius:
                      '6px',
                    overflow:
                      'hidden',
                  }}
                >
                  <div
                    style={{
                      width:
                        `${betterPct}%`,
                      background:
                        '#24975a',
                    }}
                  />
  
                  <div
                    style={{
                      width:
                        `${samePct}%`,
                      background:
                        '#bfc4c9',
                    }}
                  />
  
                  <div
                    style={{
                      width:
                        `${worsePct}%`,
                      background:
                        '#d93a31',
                    }}
                  />
                </div>
  
                <div
                  style={{
                    display:
                      'flex',
                    gap:
                      '16px',
                    marginTop:
                      '7px',
                    color:
                      '#64748b',
                    fontSize:
                      '12px',
                  }}
                >
                  <span>
                    Better:{' '}
                    {
                      row.better
                    }{' '}
                    (
                    {betterPct.toFixed(
                      1,
                    )}
                    %)
                  </span>
  
                  <span>
                    No different:{' '}
                    {
                      row.same
                    }{' '}
                    (
                    {samePct.toFixed(
                      1,
                    )}
                    %)
                  </span>
  
                  <span>
                    Worse:{' '}
                    {
                      row.worse
                    }{' '}
                    (
                    {worsePct.toFixed(
                      1,
                    )}
                    %)
                  </span>
                </div>
              </div>
            );
          },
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
  
  function LegendBox({
    color,
    label,
  }: {
    color: string;
    label: string;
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
          }}
        />
  
        {label}
      </div>
    );
  }