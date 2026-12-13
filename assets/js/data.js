/* Outilys — données par pays et sources. Mettre à jour ici, puis changer O.MAJ. */
(function (g) {
  'use strict';
  const O = g.O;
  O.MAJ = '2026-12-13';

  O.PAYS = {
    fr: { nom: 'France', locale: 'fr-FR', devise: 'EUR', tva: [20, 10, 5.5, 2.1, 8.5, 0], tvaNom: 'TVA', idLabel: 'SIRET', idPh: '123 456 789 00012', regLabel: 'RCS / Répertoire des métiers', vatPh: 'FR12 345678901', franchise: 'TVA non applicable, art. 293 B du code général des impôts', carte: [85, 55], pays: 'France' },
    be: { nom: 'Belgique', locale: 'fr-BE', devise: 'EUR', tva: [21, 12, 6, 0], tvaNom: 'TVA', idLabel: 'N° d’entreprise (BCE)', idPh: '0123.456.789', regLabel: 'RPM (tribunal)', vatPh: 'BE 0123.456.789', franchise: 'Régime particulier de franchise des petites entreprises', carte: [85, 55], pays: 'Belgique' },
    ch: { nom: 'Suisse', locale: 'fr-CH', devise: 'CHF', tva: [8.1, 3.8, 2.6, 0], tvaNom: 'TVA', idLabel: 'IDE', idPh: 'CHE-123.456.789', regLabel: 'Registre du commerce', vatPh: 'CHE-123.456.789 TVA', franchise: 'Non assujetti à la TVA', carte: [85, 55], pays: 'Suisse' },
    lu: { nom: 'Luxembourg', locale: 'fr-LU', devise: 'EUR', tva: [17, 14, 8, 3, 0], tvaNom: 'TVA', idLabel: 'N° RCS', idPh: 'B123456', regLabel: 'Autorisation d’établissement', vatPh: 'LU12345678', franchise: 'TVA non applicable — régime de franchise des petites entreprises', carte: [85, 55], pays: 'Luxembourg' },
    qc: { nom: 'Québec', locale: 'fr-CA', devise: 'CAD', tva: [14.975, 5, 0], tvaNom: 'Taxes', idLabel: 'NEQ', idPh: '1234567890', regLabel: 'N° TVQ', vatPh: 'TPS 123456789 RT0001', franchise: 'Petit fournisseur : taxes non perçues', carte: [89, 51], pays: 'Canada' }
  };
  O.TOUS = ['fr', 'be', 'ch', 'lu', 'qc'];

  /* lu : page consultée (sa date est affichée) ; ref : lien vers le texte officiel. */
  const s = (pays, label, url, etat, date) => ({ pays, label, url, etat, date });
  O.SOURCES = {
    frDette: s('fr', 'Justice.fr — Reconnaissance de dette entre particuliers', 'https://www.justice.fr/fiche/reconnaissance-dette-entre-particuliers', 'lu', 'page mise à jour le 22/11/2024'),
    frEDL: s('fr', 'ANIL — État des lieux : modalités du décret n° 2016-382', 'https://www.anil.org/documentation-experte/analyses-juridiques-jurisprudence/analyses-juridiques/analyses-juridiques-2016/modalite-detablissement-de-letat-des-lieux-et-prise-en-compte-de-la-vetuste', 'lu', 'analyse à jour au 04/04/2016'),
    frAST: s('fr', 'Service-Public — Autorisation de sortie du territoire', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1359', 'lu', 'fiche vérifiée le 30/10/2026'),
    frCession: s('fr', 'Service-Public — Certificat de cession d’un véhicule d’occasion', 'https://www.service-public.gouv.fr/particuliers/vosdroits/R20300', 'lu'),
    frProcVote: s('fr', 'Service-Public — Voter par procuration', 'https://www.service-public.gouv.fr/particuliers/vosdroits/R12675', 'lu'),
    beVoyage: s('be', 'SPF Affaires étrangères — Voyager avec des enfants mineurs', 'https://diplomatie.belgium.be/fr/conseils-aux-voyageurs/voyager-avec-des-enfants-mineurs', 'lu'),
    luParent: s('lu', 'Guichet.lu — Autorisation parentale', 'https://guichet.public.lu/fr/citoyens/famille-education/vie-conjugale/certificats/certificat-autorisation-parentale.html', 'lu'),
    frFacture: s('fr', 'Service-Public Entreprendre — Mentions obligatoires sur une facture', 'https://entreprendre.service-public.gouv.fr/vosdroits/F31808', 'lu', 'fiche vérifiée le 11/08/2026'),
    frEfact: s('fr', 'economie.gouv.fr — Mentions obligatoires d’une facture', 'https://www.economie.gouv.fr/entreprises/gerer-son-entreprise-au-quotidien/gerer-sa-comptabilite-et-ses-demarches/mentions-obligatoires-dune-facture-tout-savoir', 'lu', 'page du 25/02/2026'),
    frEssai: s('fr', 'Service-Public — Période d’essai', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1643', 'lu', 'fiche vérifiée le 12/08/2026'),
    frSolde: s('fr', 'Service-Public — Solde de tout compte', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F86', 'lu', 'fiche vérifiée le 30/01/2026'),
    frBail: s('fr', 'Service-Public — Congé donné par le locataire', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1168', 'lu', 'fiche vérifiée le 16/04/2026'),
    frDemission: s('fr', 'Service-Public — Rupture du CDI (dont démission)', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F10033', 'lu', 'fiche vérifiée le 09/07/2024'),
    frQuittance: s('fr', 'Service-Public — Quittance de loyer', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F35247', 'lu', 'fiche vérifiée le 25/08/2025'),
    frTravail: s('fr', 'Service-Public — Certificat de travail', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F87', 'lu', 'fiche vérifiée le 12/03/2026'),
    beDemission: s('be', 'SPF Emploi — Délais de préavis en cas de démission', 'https://emploi.belgique.be/fr/themes/contrats-de-travail/fin-du-contrat-de-travail/fin-du-contrat-duree-indeterminee-1', 'lu'),
    beEfact: s('be', 'SPF Économie — Facturation électronique obligatoire depuis le 1/1/2026', 'https://news.economie.fgov.be/248657-factures-papier-et-pdf-c-est-du-passe-votre-entreprise-est-elle-prete-pour-l-e-facturation/', 'lu'),
    beFacture: s('be', 'SPF Finances — Comptabilité et facturation', 'https://finances.belgium.be/fr/entreprises/tva/comptabilite-facturation/comptabilite-facturation', 'lu'),
    beContrat: s('be', 'Loi du 3 juillet 1978 relative aux contrats de travail (dont art. 21)', 'https://wallex.wallonie.be/eli/loi-decret/1978/07/03/1978070303', 'lu'),
    beAssur: s('be', 'Wikifin — Assurances', 'https://www.wikifin.be/fr/budget-payer-emprunter-et-assurer/sassurer/quest-ce-quune-assurance-et-est-ce-que-cest-13', 'lu'),
    chCO: s('ch', 'Fedlex — Code des obligations (art. 88, 266c, 330a, 335b, 335c)', 'https://www.fedlex.admin.ch/eli/cc/27/317_321_377/fr', 'lu'),
    chTVA: s('ch', 'AFC — Taux de TVA en Suisse', 'https://www.estv.admin.ch/fr/taux-de-la-tva-suisse', 'lu'),
    luDemission: s('lu', 'Guichet.lu — Démission avec préavis', 'https://guichet.public.lu/fr/citoyens/travail/fin-contrat/demission/resiliation-contrat-preavis.html', 'lu'),
    luFacture: s('lu', 'Guichet.lu — Facture', 'https://guichet.public.lu/fr/entreprises/gestion-juridique-comptabilite/facturation/encaissement/facture.html', 'lu', 'page modifiée le 05/10/2023'),
    luFranchise: s('lu', 'Guichet.lu — Inscription à la TVA et franchise', 'https://guichet.public.lu/fr/entreprises/creation-developpement/obligations-fiscales-sociales/impots/inscription-tva.html', 'lu', 'page modifiée le 17/02/2025'),
    qcNormes: s('qc', 'LégisQuébec — Loi sur les normes du travail', 'https://www.legisquebec.gouv.qc.ca/fr/document/lc/N-1.1', 'ref'),
    qcTaxes: s('qc', 'Revenu Québec — Calcul de la TPS et de la TVQ', 'https://www.revenuquebec.ca/fr/entreprises/taxes/tpstvh-et-tvq/perception-de-la-tps-et-de-la-tvq/calcul-des-taxes/', 'lu'),
    qcVente: s('qc', 'SAAQ — Transfert d’un véhicule entre particuliers', 'https://saaq.gouv.qc.ca/en/vehicle-registration/registering-vehicle/automobile-motor-home/passenger-vehicle-between-individuals', 'lu', 'page en anglais'),
    beSolde: s('be', 'SPF Emploi — Décompte de paie et quittance pour solde de compte', 'https://emploi.belgique.be/fr/themes/remuneration/protection-de-la-remuneration/decompte-de-paie-et-quittance-pour-solde-de', 'lu'),
    luSolde: s('lu', 'Inspection du travail et des mines — Validité du reçu pour solde de tout compte', 'https://itm.public.lu/fr/questions-reponses/droit-travail/remuneration/e/e2.html', 'lu', 'mise à jour le 21/07/2020'),
    frVente: s('fr', 'Service-Public — Vendre ou donner son véhicule', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1707', 'lu', 'fiche vérifiée le 13/10/2026'),
    beOccasion: s('be', 'Belgium.be — Acheter un véhicule d’occasion', 'https://www.belgium.be/fr/mobilite/vehicules/acheter_ou_vendre_un_vehicule/acheter_d_occasion', 'lu'),
    luVente: s('lu', 'Guichet.lu — Vendre un véhicule immatriculé au Luxembourg', 'https://guichet.public.lu/fr/citoyens/transport/transports-individuels/vehicule-motorise/vendre-retirer-vehicule/vendre-vehicule-luxembourg.html', 'lu', 'page modifiée le 23/04/2026')
  };

  O.sourceMeta = x => [x.etat === 'lu' ? 'Consultée le ' + O.date(O.MAJ, false) : 'Texte officiel', x.date].filter(Boolean).join(' · ');
  O.sourceLine = id => {
    const x = O.SOURCES[id];
    return `<li><a href="${x.url}" target="_blank" rel="noopener">${x.label}</a><small>${O.sourceMeta(x)}</small></li>`;
  };

  O.DISCLAIMER = 'Les modèles et calculs d’Outilys sont fournis à titre informatif, sans garantie d’exactitude, d’exhaustivité ou d’actualité. Ils ne constituent pas un conseil juridique, fiscal, social ou comptable. Les règles changent et dépendent de votre situation, de votre convention collective et de votre secteur : relisez, adaptez et faites vérifier tout document important par un professionnel. Vous restez seul responsable de l’usage des documents produits ; l’éditeur d’Outilys décline toute responsabilité pour tout dommage direct ou indirect lié à leur utilisation, dans les limites permises par la loi.';

  O.legalBox = (t, c) => {
    const info = t.legal ? t.legal(c) : null;
    if (!info) return '';
    return `<div class="legal">
      <h2>Ce qu’il faut savoir — ${O.PAYS[c].nom}</h2>
      <ul class="points">${info.points.map(p => `<li>${p}</li>`).join('')}</ul>
      ${info.src && info.src.length ? `<h3>Sources</h3><ul class="srcs">${info.src.map(O.sourceLine).join('')}</ul>` : '<p class="nosrc">Pour ce pays, ce modèle est une base de rédaction : adaptez-le à votre situation.</p>'}
      <p class="maj">Dernière mise à jour du modèle : ${O.date(O.MAJ)}.</p>
      <p class="disc"><strong>Décharge de responsabilité.</strong> ${O.DISCLAIMER}</p>
    </div>`;
  };
})(window);
