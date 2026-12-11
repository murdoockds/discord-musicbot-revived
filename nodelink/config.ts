// NodeLink 3.9.0 config for Discord-MusicBot, tuned for low memory.
// Changes from config.default.ts: port 2333, cluster off (one process),
// specialized source worker off, every source except youtube/soundcloud/http off,
// lyrics, meanings, metrics and mix off, resampling 'fastest', log level warn.
// Run under Bun with --smol (see nodelink/Dockerfile): ~72 MB idle vs ~156 MB on Node.
import type { NodelinkConfig } from './src/typings/config/config.types.ts'

export const config: NodelinkConfig = {
  server: {
    host: '0.0.0.0',
    port: 2333,
    password: 'youshallnotpass',
    useBunServer: true,
    cors: false
  },

  cluster: {
    enabled: false,
    workers: 0,
    minWorkers: 1,
    runtime: {
      workerMaxOldSpaceMb: 0,
      workerExposeGc: false,
      workerExecArgv: [],
      sourceWorkerMaxOldSpaceMb: 0,
      sourceWorkerExposeGc: false,
      sourceWorkerExecArgv: []
    },
    specializedSourceWorker: {
      enabled: false,
      count: 1,
      microWorkers: 2,
      tasksPerWorker: 32,
      silentLogs: true
    },
    timeouts: {
      heavyMs: 6000,
      fastMs: 4000
    },
    commandTimeout: 6000,
    fastCommandTimeout: 4000,
    maxRetries: 2,
    hibernation: {
      enabled: true,
      timeoutMs: 1200000
    },
    scaling: {
      maxPlayersPerWorker: 20,
      targetUtilization: 0.7,
      scaleUpThreshold: 0.75,
      scaleDownThreshold: 0.3,
      checkIntervalMs: 5000,
      idleWorkerTimeoutMs: 60000,
      queueLengthScaleUpFactor: 5,
      lagPenaltyLimit: 60,
      cpuPenaltyLimit: 0.85
    },
    endpoint: {
      patchEnabled: true,
      allowExternalPatch: false,
      code: 'CAPYBARA'
    }
  },

  logging: {
    // 'warn': at 'info' NodeLink logs every request body, including the Discord
    // voice token from voice updates. Warnings and errors still show.
    level: 'warn',
    file: {
      enabled: false,
      path: 'logs',
      rotation: 'daily',
      ttlDays: 7
    },
    debug: {
      all: false,
      request: true,
      session: true,
      player: true,
      filters: true,
      sources: true,
      lyrics: true,
      youtube: true,
      'youtube-cipher': true,
      sabr: false,
      potoken: false
    }
  },

  connection: {
    logAllChecks: false,
    interval: 300000,
    timeout: 10000,
    thresholds: {
      bad: 1,
      average: 5
    }
  },

  rateLimit: {
    enabled: true,
    maxEntries: 10000,
    global: {
      maxRequests: 1000,
      timeWindowMs: 60000
    },
    perIp: {
      maxRequests: 100,
      timeWindowMs: 10000
    },
    perUserId: {
      maxRequests: 50,
      timeWindowMs: 5000
    },
    perGuildId: {
      maxRequests: 20,
      timeWindowMs: 5000
    },
    ignorePaths: [],
    ignore: {
      userIds: [],
      guildIds: [],
      ips: []
    }
  },

  dosProtection: {
    enabled: true,
    thresholds: {
      burstRequests: 50,
      timeWindowMs: 10000
    },
    mitigation: {
      delayMs: 500,
      blockDurationMs: 300000
    },
    ignore: {
      userIds: [],
      guildIds: [],
      ips: []
    }
  },

  trustProxy: false,

  network: {
    proxy: {
      enabled: false,
      strategy: 'RoundRobin',
      retries: 3,
      timeout: 10000,
      shuffleOnStart: true,
      list: []
    },
    connection: {
      logAllChecks: false,
      interval: 300000,
      timeout: 10000,
      thresholds: {
        bad: 1,
        average: 5
      }
    },
    routePlanner: {
      strategy: 'RotateOnBan',
      bannedIpCooldown: 600000,
      ipBlocks: []
    }
  },

  search: {
    maxResults: 10,
    defaultSource: ['youtube', 'soundcloud'],
    unifiedSources: ['youtube', 'soundcloud'],
    resolveExternalLinks: false,
    fetchChannelInfo: false
  },

  playback: {
    maxPlaylistLength: 100,
    playerUpdateInterval: 2000,
    statsUpdateInterval: 30000,
    trackStuckThresholdMs: 10000,
    eventTimeoutMs: 15000,
    zombieThresholdMs: 60000,
    sponsorblock: {
      enabled: false,
      api: 'https://sponsor.ajay.app',
      categories: [
        'sponsor',
        'selfpromo',
        'interaction',
        'intro',
        'outro',
        'preview',
        'music_offtopic',
        'filler'
      ],
      actionTypes: ['skip'],
      skipMarginMs: 150
    },
    filters: {
      enabled: {
        tremolo: true,
        vibrato: true,
        lowpass: true,
        highpass: true,
        rotation: true,
        karaoke: true,
        distortion: true,
        channelMix: true,
        equalizer: true,
        chorus: true,
        compressor: true,
        echo: true,
        phaser: true,
        timescale: true
      }
    },
    audio: {
      quality: 'high',
      encryption: 'aead_xchacha20_poly1305_rtpsize',
      resamplingQuality: 'fastest',
      loudnessNormalizer: false,
      lookaheadMs: 5,
      gateThresholdLUFS: -60,
      fading: {
        enabled: false,
        trackStart: {
          duration: 0,
          curve: 'linear',
          type: 'volume'
        },
        trackEnd: {
          duration: 0,
          curve: 'linear',
          type: 'volume'
        },
        trackStop: {
          duration: 0,
          curve: 'linear',
          type: 'volume'
        },
        seek: {
          duration: 0,
          curve: 'linear',
          type: 'volume'
        },
        pause: {
          duration: 0,
          curve: 'sinusoidal',
          type: 'tape'
        },
        resume: {
          duration: 0,
          curve: 'sinusoidal',
          type: 'tape'
        },
        ducking: {
          enabled: false,
          duration: 0,
          targetVolume: 0.3,
          curve: 'linear'
        }
      },
      crossfade: {
        enabled: false,
        duration: 0,
        curve: 'sinusoidal',
        mode: 'preload',
        minBufferMs: 250,
        bufferMs: 0
      }
    },
    voiceReceive: {
      enabled: false,
      format: 'opus'
    },
    mix: {
      enabled: true,
      defaultVolume: 0.8,
      maxLayersMix: 5,
      autoCleanup: true
    }
  },

  api: {
    enableTrackStreamEndpoint: false,
    enableLoadStreamEndpoint: false,
    metrics: {
      enabled: true,
      authorization: {
        type: 'Bearer',
        username: 'admin',
        password: ''
      }
    }
  },

  experimental: {
    enableHoloTracks: false
  },

  sources: {
    youtube: {
      enabled: true,
      allowItag: [],
      targetItag: null,
      getOAuthToken: false,
      hl: 'en',
      gl: 'US',
      proxies: [],
      mirrorOfficialAlbums: false,
      fallbackSources: ['soundcloud'],
      clients: {
        search: ['Android'],
        playback: [
          'VisionOs',
          'AndroidVR',
          'TV_DOWN',
          'TV',
          'TVCast',
          'WebEmbedded',
          'WebParentTools',
          'Web',
          'IOS'
        ],
        resolve: [
          'VisionOs',
          'AndroidVR',
          'TV_DOWN',
          'TV',
          'TVCast',
          'WebEmbedded',
          'WebParentTools',
          'IOS',
          'Web'
        ],
        settings: {
          TV: {
            refreshToken: ['']
          }
        }
      },
      cipher: {
        url: 'https://cipher.kikkia.dev/api',
        token: null
      }
    },

    spotify: {
      enabled: false,
      clientId: '',
      clientSecret: '',
      externalAuthUrl: 'http://get.1lucas1apk.fun/spotify/gettoken',
      market: 'US',
      playlistLoadLimit: 1,
      playlistPageLoadConcurrency: 10,
      albumLoadLimit: 1,
      albumPageLoadConcurrency: 5,
      allowExplicit: true,
      allowLocalFiles: false,
      sp_dc: ''
    },

    applemusic: {
      enabled: false,
      mediaApiToken: 'token_here',
      market: 'US',
      playlistLoadLimit: 0,
      albumLoadLimit: 0,
      playlistPageLoadConcurrency: 5,
      albumPageLoadConcurrency: 5,
      allowExplicit: true
    },

    vkmusic: {
      enabled: false,
      userToken: '',
      userCookie: '',
      proxy: {
        url: '',
        username: '',
        password: ''
      },
      network: {
        proxy: {
          url: '',
          username: '',
          password: ''
        }
      }
    },

    deezer: {
      enabled: false,
      arl: '',
      decryptionKey: ''
    },

    tidal: {
      enabled: false,
      token: 'token_here',
      countryCode: 'US',
      playlistLoadLimit: 2,
      playlistPageLoadConcurrency: 5,
      hifiApis: [''],
      hifiQualities: ['HI_RES_LOSSLESS', 'LOSSLESS', 'HIGH', 'LOW']
    },

    jiosaavn: {
      enabled: false,
      playlistLoadLimit: 50,
      artistLoadLimit: 20,
      proxy: {
        url: '',
        username: '',
        password: ''
      },
      network: {
        proxy: {
          url: '',
          username: '',
          password: ''
        }
      },
      secretKey: '38346591'
    },

    gaana: {
      enabled: false,
      streamQuality: 'high',
      playlistLoadLimit: 100,
      albumLoadLimit: 100,
      artistLoadLimit: 100,
      proxy: {
        url: '',
        username: '',
        password: ''
      },
      network: {
        proxy: {
          url: '',
          username: '',
          password: ''
        }
      }
    },

    yandexmusic: {
      enabled: false,
      accessToken: '',
      allowUnavailable: false,
      allowExplicit: true,
      artistLoadLimit: 1,
      albumLoadLimit: 1,
      playlistLoadLimit: 1,
      proxy: {
        url: '',
        username: '',
        password: ''
      },
      network: {
        proxy: {
          url: '',
          username: '',
          password: ''
        }
      }
    },

    eternalbox: {
      enabled: false,
      baseUrl: 'https://eternalboxmirror.xyz',
      searchResults: 30,
      enrichSpotify: true,
      includeAnalysis: true,
      includeAnalysisSummary: true,
      eternalStream: true,
      cacheMaxBytes: 20971520,
      maxBranches: 4,
      maxBranchThreshold: 75,
      branchThresholdStart: 10,
      branchThresholdStep: 5,
      branchTargetDivisor: 6,
      addLastEdge: true,
      justBackwards: false,
      justLongBranches: false,
      removeSequentialBranches: true,
      useFilteredSegments: true,
      minRandomBranchChance: 0.18,
      maxRandomBranchChance: 0.5,
      randomBranchChanceDelta: 0.09,
      timbreWeight: 1,
      pitchWeight: 10,
      loudStartWeight: 1,
      loudMaxWeight: 1,
      durationWeight: 100,
      confidenceWeight: 1,
      infiniteStream: true,
      maxReconnects: 0,
      reconnectDelayMs: 1000
    },

    songlink: {
      enabled: false,
      apiKey: '',
      userCountry: 'US',
      songIfSingle: true,
      useApi: true,
      useScrapeFallback: true,
      preferredPlatforms: [
        'spotify',
        'appleMusic',
        'youtubeMusic',
        'youtube',
        'deezer',
        'tidal',
        'amazonMusic',
        'soundcloud',
        'bandcamp',
        'audius',
        'audiomack',
        'pandora',
        'itunes',
        'amazonStore'
      ],
      fallbackToAny: true
    },

    http: {
      enabled: true,
      userAgent: ''
    },

    flowery: {
      enabled: false,
      voice: 'Salli',
      translate: false,
      silence: 0,
      speed: 1.0,
      enforceConfig: false
    },

    lazypytts: {
      enabled: false,
      service: 'Cerence',
      voice: 'Luciana',
      maxTextLength: 3000,
      enforceConfig: false
    },

    pipertts: {
      enabled: false,
      url: 'http://localhost:5000',
      voice: 'en_US-lessac-medium',
      speaker: 0,
      speaker_id: '',
      length_scale: 1.0,
      noise_scale: 0.667,
      noise_w_scale: 0.8
    },

    audius: {
      enabled: false,
      appName: '',
      apiKey: '',
      apiSecret: '',
      playlistLoadLimit: 100,
      albumLoadLimit: 100
    },

    qobuz: {
      enabled: false,
      userToken: '',
      formatId: '5',
      allowExplicit: true
    },

    monochrome: {
      enabled: false,
      instances: [],
      streamingInstances: [],
      quality: 'HI_RES_LOSSLESS',
      qobuzQuality: 6
    },

    pandora: {
      enabled: false,
      csrfToken: '',
      remoteTokenUrl: 'https://get.1lucas1apk.fun/pandora/gettoken'
    },

    amazonmusic: {
      enabled: false,
      playlistLoadLimit: 0,
      albumLoadLimit: 0
    },

    bluesky: {
      enabled: false,
      maxSearchResults: 10
    },

    anghami: {
      enabled: false,
      cookies: ''
    },

    rss: {
      enabled: false
    },

    mixcloud: {
      enabled: false
    },

    audiomack: {
      enabled: false
    },

    bandcamp: {
      enabled: false
    },

    newgrounds: {
      enabled: false
    },

    soundcloud: {
      enabled: true,
      clientId: ''
    },

    local: {
      enabled: false,
      basePath: './local-music/'
    },

    vimeo: {
      enabled: false
    },

    iheartradio: {
      enabled: false
    },

    telegram: {
      enabled: false
    },

    shazam: {
      enabled: false,
      allowExplicit: true
    },

    bilibili: {
      enabled: false,
      sessdata: '',
      network: {
        proxy: {
          url: '',
          username: '',
          password: ''
        }
      }
    },

    genius: {
      enabled: false
    },

    pinterest: {
      enabled: false
    },

    'google-tts': {
      enabled: false,
      language: 'en-US'
    },

    instagram: {
      enabled: false
    },

    kwai: {
      enabled: false
    },

    twitch: {
      enabled: false
    },

    nicovideo: {
      enabled: false
    },

    reddit: {
      enabled: false
    },

    tumblr: {
      enabled: false
    },

    twitter: {
      enabled: false
    },

    lastfm: {
      enabled: false,
      apiKey: ''
    },

    netease: {
      enabled: false
    },

    letrasmus: {
      enabled: false
    },

    googledrive: {
      enabled: false,
      cookies: ''
    },

    tiktok: {
      enabled: false
    }
  },

  lyrics: {
    fallbackSource: 'genius',
    preferredSources: [],
    youtube: {
      enabled: false
    },
    genius: {
      enabled: false
    },
    musixmatch: {
      enabled: false
    },
    deezer: {
      enabled: false
    },
    lrclib: {
      enabled: false
    },
    letrasmus: {
      enabled: false
    },
    bilibili: {
      enabled: false
    },
    yandexmusic: {
      enabled: false
    },
    monochrome: {
      enabled: false
    }
  },

  meanings: {
    letrasmus: {
      enabled: false
    },
    wikipedia: {
      enabled: false
    }
  },

  metrics: {
    enabled: false,
    authorization: {
      type: 'Bearer',
      username: 'admin',
      password: ''
    }
  },

  mix: {
    enabled: false,
    defaultVolume: 0.8,
    maxLayersMix: 5,
    autoCleanup: true
  },

  cache: {
    diskEnabled: true
  },

  plugins: [],
  pluginConfig: {}
}

export default config
