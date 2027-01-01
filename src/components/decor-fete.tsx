import { EtoilesNoel, GuirlandeNoel } from "./noel";
import { GuirlandeNouvelAn } from "./nouvel-an";
import { FeuArtifice } from "./feu-artifice";
import { TraineauNoel } from "./traineau-noel";
import type { Fete } from "./fetes";

/** Décor à poser en haut d'une zone en position relative. */
export function DecorFete({ fete }: { fete: Fete }) {
  return (
    <>
      {fete.nom === "noel" ? <GuirlandeNoel /> : <GuirlandeNouvelAn annee={fete.annee} />}
      <EtoilesNoel />
      {fete.nom === "noel" ? <TraineauNoel /> : <FeuArtifice />}
    </>
  );
}

/** Le mot de la fête, sous le nom de l'institut ou au-dessus du titre. */
export function voeux(fete: Fete): string {
  return fete.nom === "noel" ? "Joyeuses fêtes ma Chic ✨" : `Bonne année ${fete.annee} ma Chic ✨`;
}
