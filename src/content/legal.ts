import type { Langue } from "@/lib/i18n";
import {
  adressePostale,
  ENTREPRISE,
  telephoneAffiche,
  type Coordonnees,
} from "./entreprise";

export type PageLegale = "mentions" | "confidentialite";
export type SectionLegale = { titre: string; paragraphes: string[] };

/* Les pages légales, partie d'un modèle rempli avec les données de
   l'entreprise. À faire relire avant la mise en ligne : l'avertissement en
   tête de page se retire après relecture. Les valeurs entre crochets sont
   encore inconnues. */
export const A_RELIRE: Record<Langue, string> = {
  fr: "Texte à faire relire avant la mise en ligne.",
  nl: "Tekst na te lezen vóór de publicatie.",
};

/* Les textes dépendent des coordonnées : ils se calculent à chaque rendu,
   avec celles que la page a lues. */
function modeles(
  c: Coordonnees,
): Record<PageLegale, Record<Langue, SectionLegale[]>> {
  const siege = adressePostale(c);
  return {
    mentions: {
      fr: [
        {
          titre: "Éditeur du site",
          paragraphes: [
            `${ENTREPRISE.nom}, société à responsabilité limitée (SRL).`,
            `Siège : ${siege}, Belgique.`,
            `Numéro d'entreprise (BCE) et TVA : ${ENTREPRISE.bce}.`,
            `E-mail : ${c.email}. Téléphone : ${telephoneAffiche(c)}.`,
          ],
        },
        {
          titre: "Hébergement",
          paragraphes: [
            "Netlify, Inc., San Francisco, États-Unis (netlify.com).",
          ],
        },
        {
          titre: "Photos",
          paragraphes: [
            `Les photos de chantier appartiennent à ${ENTREPRISE.nom}. Certaines images d'illustration proviennent d'Unsplash, sous la licence Unsplash.`,
          ],
        },
      ],
      nl: [
        {
          titre: "Uitgever van de website",
          paragraphes: [
            `${ENTREPRISE.nom}, besloten vennootschap (SRL/BV).`,
            `Maatschappelijke zetel: ${siege}, België.`,
            `Ondernemingsnummer (KBO) en btw: ${ENTREPRISE.bce}.`,
            `E-mail: ${c.email}. Telefoon: ${telephoneAffiche(c)}.`,
          ],
        },
        {
          titre: "Hosting",
          paragraphes: [
            "Netlify, Inc., San Francisco, Verenigde Staten (netlify.com).",
          ],
        },
        {
          titre: "Foto's",
          paragraphes: [
            `De werffoto's zijn eigendom van ${ENTREPRISE.nom}. Sommige illustraties komen van Unsplash, onder de Unsplash-licentie.`,
          ],
        },
      ],
    },
    confidentialite: {
      fr: [
        {
          titre: "Responsable du traitement",
          paragraphes: [
            `${ENTREPRISE.nom}, ${siege}, numéro d'entreprise ${ENTREPRISE.bce}. Pour toute question sur vos données : ${c.email}.`,
          ],
        },
        {
          titre: "Les données que nous recevons",
          paragraphes: [
            "Par le formulaire « Être rappelé » : votre nom, votre téléphone, le jour et le moment choisis, et, si vous les donnez, votre e-mail, le type de travaux et votre message.",
            "Par la demande de devis : votre nom, votre téléphone, votre e-mail, la commune du chantier, les types de travaux, la description du projet et les photos que vous joignez.",
            "Votre adresse IP sert, sous une forme chiffrée qui ne permet pas de la retrouver, à limiter le nombre de demandes et à bloquer les abus. Elle est effacée au plus tard après un mois.",
          ],
        },
        {
          titre: "Pourquoi, et sur quelle base",
          paragraphes: [
            "Ces données servent uniquement à répondre à votre demande : vous rappeler, préparer une visite ou un devis. Elles ne sont ni vendues ni utilisées pour de la publicité.",
            "Base légale : les mesures précontractuelles prises à votre demande (article 6.1.b du RGPD). La protection contre les abus repose sur notre intérêt légitime (article 6.1.f).",
          ],
        },
        {
          titre: "Durée de conservation",
          paragraphes: [
            "Les demandes, et les photos jointes, sont effacées 12 mois après leur réception.",
            "Les photos jointes à une demande qui n'a pas été envoyée jusqu'au bout sont effacées dans les deux mois.",
          ],
        },
        {
          titre: "Qui y a accès",
          paragraphes: [
            `Seul ${ENTREPRISE.nom} lit vos demandes. Nos sous-traitants techniques : Netlify (hébergement du site et des demandes), Cloudinary (photos), Brevo (envoi des e-mails) et Cloudflare Turnstile (protection anti-spam). DeepL traduit les textes publiés par BetaPro, sans recevoir vos données.`,
            "Certains de ces prestataires sont établis hors de l'Union européenne, notamment aux États-Unis. Ces transferts sont encadrés par les clauses contractuelles types de la Commission européenne.",
          ],
        },
        {
          titre: "Vos droits",
          paragraphes: [
            `Vous pouvez demander l'accès à vos données, leur rectification ou leur effacement, et vous opposer à leur traitement, en écrivant à ${c.email}.`,
            "Vous pouvez aussi introduire une plainte auprès de l'Autorité de protection des données, rue de la Presse 35, 1000 Bruxelles (autoriteprotectiondonnees.be).",
          ],
        },
        {
          titre: "Cookies",
          paragraphes: [
            "Le site n'utilise aucun cookie de suivi ni de mesure d'audience. La protection anti-spam Cloudflare Turnstile, chargée sur les pages qui ont un formulaire, ne sert pas à vous suivre.",
            "Seul l'espace d'administration, réservé à BetaPro, dépose un cookie de session, strictement nécessaire à la connexion.",
          ],
        },
      ],
      nl: [
        {
          titre: "Verwerkingsverantwoordelijke",
          paragraphes: [
            `${ENTREPRISE.nom}, ${siege}, ondernemingsnummer ${ENTREPRISE.bce}. Voor vragen over uw gegevens: ${c.email}.`,
          ],
        },
        {
          titre: "De gegevens die we ontvangen",
          paragraphes: [
            'Via het formulier "Teruggebeld worden": uw naam, uw telefoonnummer, de gekozen dag en het gekozen moment, en, als u ze opgeeft, uw e-mailadres, het soort werken en uw bericht.',
            "Via de offerteaanvraag: uw naam, uw telefoonnummer, uw e-mailadres, de gemeente van de werf, het soort werken, de beschrijving van het project en de foto's die u toevoegt.",
            "Uw IP-adres wordt, in een versleutelde vorm waaruit het niet terug te vinden is, gebruikt om het aantal aanvragen te beperken en misbruik te blokkeren. Het wordt uiterlijk na een maand gewist.",
          ],
        },
        {
          titre: "Waarom, en op welke grondslag",
          paragraphes: [
            "Deze gegevens dienen alleen om op uw aanvraag te antwoorden: u terugbellen, een bezoek of een offerte voorbereiden. Ze worden niet verkocht en niet voor reclame gebruikt.",
            "Rechtsgrond: precontractuele maatregelen op uw verzoek (artikel 6.1.b van de AVG). De bescherming tegen misbruik steunt op ons gerechtvaardigd belang (artikel 6.1.f).",
          ],
        },
        {
          titre: "Bewaartermijn",
          paragraphes: [
            "Aanvragen en bijgevoegde foto's worden 12 maanden na ontvangst gewist.",
            "Foto's bij een aanvraag die niet volledig werd verzonden, worden binnen twee maanden gewist.",
          ],
        },
        {
          titre: "Wie heeft toegang",
          paragraphes: [
            `Alleen ${ENTREPRISE.nom} leest uw aanvragen. Onze technische verwerkers: Netlify (hosting van de website en de aanvragen), Cloudinary (foto's), Brevo (verzending van e-mails) en Cloudflare Turnstile (antispambescherming). DeepL vertaalt de teksten die BetaPro publiceert, zonder uw gegevens te ontvangen.`,
            "Sommige van deze dienstverleners zijn gevestigd buiten de Europese Unie, onder meer in de Verenigde Staten. Deze doorgiften worden omkaderd door de modelcontractbepalingen van de Europese Commissie.",
          ],
        },
        {
          titre: "Uw rechten",
          paragraphes: [
            `U kunt inzage, verbetering of wissing van uw gegevens vragen en u tegen de verwerking verzetten, door te schrijven naar ${c.email}.`,
            "U kunt ook een klacht indienen bij de Gegevensbeschermingsautoriteit, Drukpersstraat 35, 1000 Brussel (gegevensbeschermingsautoriteit.be).",
          ],
        },
        {
          titre: "Cookies",
          paragraphes: [
            "De website gebruikt geen trackingcookies en geen bezoekersstatistieken. De antispambescherming Cloudflare Turnstile, geladen op pagina's met een formulier, dient niet om u te volgen.",
            "Alleen de beheeromgeving, voorbehouden aan BetaPro, plaatst een sessiecookie die strikt nodig is om in te loggen.",
          ],
        },
      ],
    },
  };
}

export function textesLegaux(
  page: PageLegale,
  langue: Langue,
  c: Coordonnees,
): SectionLegale[] {
  return modeles(c)[page][langue];
}
