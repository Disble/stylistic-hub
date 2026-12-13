import type { LanguageToolManifest } from './languagetool.types'

/** Progress is published each time this share of the download arrived, not for every chunk. */
export const PROGRESS_STEP = 0.005

/** Times a rename is tried when Windows holds the folder (antivirus scanning a fresh java.exe, an indexer). */
export const RENAME_ATTEMPTS = 5

/** Wait between those tries, in milliseconds. */
export const RENAME_DELAY_MS = 200

/** The error codes of a folder that is busy for the moment and may be renamed a little later. */
export const BUSY_CODES: ReadonlySet<string> = new Set(['EPERM', 'EBUSY', 'EACCES'])

/** Where the resources of each language are, inside the LanguageTool folder. */
export const RESOURCE_PREFIX = 'org/languagetool/resource/'

/** The language whose resources are all kept. */
export const KEPT_LANGUAGE = 'es'

/** The list of common words of every language, kept because the language identifier reads them at startup. */
export const WORD_LIST = 'common_words.txt'

/** The jars of `libs/` that only languages other than Spanish use (`english-pos-dict` stays: Spanish reads it). */
export const DROPPED_JARS: ReadonlySet<string> = new Set([
  'asturian-pos-dict',
  'catalan-pos-dict',
  'dutch-pos-dict',
  'french-pos-dict',
  'german-pos-dict',
  'portuguese-pos-dict',
  'hanlp',
  'languagetool-ga-dicts',
  'lucene-gosen-ipadic',
  'morfologik-crh-lt',
  'morfologik-ukrainian-lt',
  'opennlp-chunk-models',
  'opennlp-postag-models',
  'opennlp-tokenize-models'
])

/** The pinned Temurin release. */
const JRE_VERSION = '21.0.13.1+2'
/** The pinned LanguageTool release. */
const LANGUAGETOOL_VERSION = '6.6'

/**
 * Temurin JRE 21 (GPL-2.0 with Classpath exception) for Windows x64 from Adoptium's GitHub release, and
 * LanguageTool 6.6 (LGPL-2.1) from languagetool.org; sizes and digests were read from the files themselves, the
 * JRE's also from Adoptium's published .sha256.txt. GitHub answers the JRE with a redirect to its release-asset
 * host; any other host is refused. LanguageTool unpacks Spanish only (about 150 MB instead of 500).
 */
export const LANGUAGETOOL_MANIFEST: LanguageToolManifest = {
  id: `jre-${JRE_VERSION.replace('+', '_')}-lt-${LANGUAGETOOL_VERSION}`,
  jre: {
    url: 'https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_x64_windows_hotspot_21.0.13.1_2.zip',
    size: 49_108_427,
    sha256: 'e15ee1e54a5a3b38027a09cedfa87bc3348d7dd3ce50866dd3d9671d7fffc6c1',
    topFolder: `jdk-${JRE_VERSION}-jre`,
    maxUncompressedSize: 400_000_000,
    redirects: [
      {
        origin: 'https://release-assets.githubusercontent.com',
        pathPrefix: '/github-production-release-asset/602574963/'
      }
    ]
  },
  languageTool: {
    url: `https://languagetool.org/download/LanguageTool-${LANGUAGETOOL_VERSION}.zip`,
    size: 251_998_221,
    sha256: '53600506b399bb5ffe1e4c8dec794fd378212f14aaf38ccef9b6f89314d11631',
    topFolder: `LanguageTool-${LANGUAGETOOL_VERSION}`,
    maxUncompressedSize: 400_000_000,
    redirects: [],
    spanishOnly: true
  }
}
