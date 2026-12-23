/* Un mot qui dépend de l'appareil (« ce téléphone », « cet ordinateur ») :
   le CSS n'en montre qu'un, celui de l'ordinateur dès 1024 px. */
export function Selon({ telephone, ordinateur }: { telephone: string; ordinateur: string }) {
  return (
    <>
      <span className="lg:hidden">{telephone}</span>
      <span className="hidden lg:inline">{ordinateur}</span>
    </>
  )
}
