/** The game's name with its seal: 艦隊決戰 as a vermilion stamp (`scripts/buildLogo.ts`) beside the name in a modern face. */
export function Logo() {
  return (
    <h1 className="logo">
      <img src={`${import.meta.env.BASE_URL}logo/seal.png`} alt="" />
      <span>Kantai Kessen</span>
    </h1>
  )
}
