/* Ce que verront les visiteurs : la même photo recadrée pour un téléphone
   (haute et étroite) et pour un ordinateur (large), avec le point important
   gardé au centre. Les barres blanches figurent le titre posé sur la photo. */
export function ApercusRecadrage({ src, position }: { src: string; position: string }) {
  return (
    <div className="flex items-end gap-5">
      <figure className="m-0 flex flex-none flex-col gap-1.5">
        <div className="relative aspect-[9/19.5] w-[108px] overflow-hidden rounded-[14px] border-[3px] border-bordure">
          {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary ou aperçu local */}
          <img
            src={src}
            alt=""
            data-testid="apercu-telephone"
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: position }}
          />
          <div className="absolute right-2.5 bottom-[34px] left-2.5 flex flex-col gap-1">
            <span className="block h-[7px] w-4/5 rounded-[1px] bg-white" />
            <span className="block h-[7px] w-[55%] rounded-[1px] bg-white" />
          </div>
        </div>
        <figcaption className="text-center text-[13px] text-texte-2">Téléphone</figcaption>
      </figure>
      <figure className="m-0 flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[6px] border-[3px] border-bordure">
          {/* eslint-disable-next-line @next/next/no-img-element -- photo Cloudinary ou aperçu local */}
          <img
            src={src}
            alt=""
            data-testid="apercu-ordinateur"
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition: position }}
          />
          <div className="absolute bottom-[18px] left-3 flex w-1/2 flex-col gap-1">
            <span className="block h-[7px] w-[90%] rounded-[1px] bg-white" />
            <span className="block h-[7px] w-[60%] rounded-[1px] bg-white" />
          </div>
        </div>
        <figcaption className="text-center text-[13px] text-texte-2">Ordinateur</figcaption>
      </figure>
    </div>
  )
}
