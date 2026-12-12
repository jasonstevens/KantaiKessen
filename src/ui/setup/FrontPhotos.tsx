import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import { FRONT_DWELL, FRONT_OPENING, FRONT_PHOTOS, type FrontPhoto, frontPhotoUrl } from './frontPhotos.ts'

/** Each photo's file, fetched once: the opening one at once, every other only as its turn comes near. */
const loads = new Map<number, Promise<void>>()

function loadPhoto(index: number): Promise<void> {
  let load = loads.get(index)
  if (!load) {
    const photo = FRONT_PHOTOS[index]
    load = new Promise(resolve => {
      if (!photo) return resolve()
      const image = new Image()
      image.onload = () => resolve()
      image.onerror = () => resolve()
      image.src = frontPhotoUrl(photo)
    })
    loads.set(index, load)
  }
  return load
}

function wrap(index: number): number {
  return (index + FRONT_PHOTOS.length) % FRONT_PHOTOS.length
}

function Print({ photo, shown }: { photo: FrontPhoto | undefined; shown: boolean }) {
  return (
    <div className={shown ? 'front-print' : 'front-print out'} aria-hidden>
      {photo && <i style={{ backgroundImage: `url(${frontPhotoUrl(photo)})`, backgroundPosition: photo.position, transform: `scale(${photo.zoom})`, transformOrigin: photo.origin }} />}
    </div>
  )
}

/**
 * The front page's photographs behind the whole screen, turning every 14 seconds in the war's order, and their
 * caption at the bottom right with a date for each to jump to. Two prints lie one over the other so each new one
 * fades in over the last; while `held` (the pointer is on the screen) the photo stays.
 */
export function FrontPhotos({ held }: { held: boolean }) {
  const [shown, setShown] = useState<{ index: number; prints: [number, number]; top: number }>({ index: FRONT_OPENING, prints: [FRONT_OPENING, FRONT_OPENING], top: 0 })
  const wanted = useRef(FRONT_OPENING)
  /** The time left to the current photo, kept when the pointer holds it. */
  const left = useRef({ index: FRONT_OPENING, ms: FRONT_DWELL })

  const show = useCallback((target: number) => {
    const index = wrap(target)
    wanted.current = index
    void loadPhoto(index).then(() => {
      if (wanted.current !== index) return
      left.current = { index, ms: FRONT_DWELL }
      setShown(was => {
        if (was.index === index) return was
        const top = 1 - was.top
        const prints: [number, number] = [was.prints[0], was.prints[1]]
        prints[top] = index
        return { index, prints, top }
      })
    })
  }, [])

  // The next photo is fetched once this one is in, so only the opening photo stands between the page and the screen.
  useEffect(() => {
    void loadPhoto(shown.index).then(() => loadPhoto(wrap(shown.index + 1)))
  }, [shown.index])

  useEffect(() => {
    if (held) return
    const index = shown.index
    const started = performance.now()
    const timer = window.setTimeout(() => show(index + 1), left.current.index === index ? left.current.ms : FRONT_DWELL)
    return () => {
      window.clearTimeout(timer)
      if (left.current.index === index) left.current = { index, ms: Math.max(800, left.current.ms - (performance.now() - started)) }
    }
  }, [held, shown.index, show])

  const photo = FRONT_PHOTOS[shown.index]
  return (
    <>
      <div className="front-photos">
        <Print photo={FRONT_PHOTOS[shown.prints[0]]} shown={shown.top === 0} />
        <Print photo={FRONT_PHOTOS[shown.prints[1]]} shown={shown.top === 1} />
        <div className="front-grain" />
        <div className="front-shade" />
      </div>
      <section className="front-reel" aria-label="Photograph">
        <p className="front-caption">
          {photo && (
            <>
              <b>{photo.lead}</b> {photo.rest}
            </>
          )}
        </p>
        <div className={held ? 'front-ticks held' : 'front-ticks'} style={{ '--front-dwell': `${FRONT_DWELL}ms` } as CSSProperties}>
          {FRONT_PHOTOS.map((each, index) => (
            <button
              key={`${each.id}-${index === shown.index ? shown.index : ''}`}
              type="button"
              className={index < shown.index ? 'seen' : undefined}
              aria-label={`${each.title}, ${each.tick}`}
              aria-current={index === shown.index}
              onClick={() => show(index)}
            >
              {each.tick}
            </button>
          ))}
        </div>
      </section>
    </>
  )
}
