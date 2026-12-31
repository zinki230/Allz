/**
 * Contenus éditoriaux des pages d'information (FAQ, guide, livraison, CGU,
 * confidentialité).
 *
 * Comme le catalogue, ce module est « CMS-ready » : les pages ne contiennent
 * aucun texte en dur. Quand le backoffice sera branché, `getInfoPage()` lira
 * `GET /api/content/{slug}` (bilingue, même forme) au lieu de ce seed.
 */

export type LocalizedText = { fr: string; en: string };

export type FaqItem = {
  question: LocalizedText;
  answer: LocalizedText;
};

export type InfoSection = {
  title: LocalizedText;
  paragraphs: LocalizedText[];
};

export type InfoPageContent = {
  title: LocalizedText;
  intro: LocalizedText;
  sections: InfoSection[];
  faq?: FaqItem[];
};

export type InfoSlug = 'about' | 'faq' | 'guide' | 'livraison' | 'conditions' | 'confidentialite';

export const infoPages: Record<InfoSlug, InfoPageContent> = {
  about: {
    title: { fr: 'À propos d’Allz', en: 'About Allz' },
    intro: {
      fr: 'Allz est une boutique en ligne camerounaise dédiée aux chaussures pour toute la famille.',
      en: 'Allz is a Cameroonian online shop dedicated to footwear for the whole family.',
    },
    sections: [
      {
        title: { fr: 'Notre mission', en: 'Our mission' },
        paragraphs: [
          {
            fr: 'Nous voulons rendre le choix de chaussures simple et accessible, avec des modèles pour femmes, hommes et enfants.',
            en: 'We want to make choosing footwear simple and accessible, with styles for women, men and children.',
          },
        ],
      },
      {
        title: { fr: 'Notre sélection', en: 'Our selection' },
        paragraphs: [
          {
            fr: 'La boutique rassemble des modèles du quotidien et des occasions spéciales. Les pointures, couleurs et prix sont indiqués sur chaque fiche produit. Notre équipe confirme la disponibilité du stock avant la commande.',
            en: 'The shop brings together everyday styles and special occasion footwear. Sizes, colors, prices and availability are shown on each product page.',
          },
        ],
      },
      {
        title: { fr: 'Commander avec Allz', en: 'Ordering with Allz' },
        paragraphs: [
          {
            fr: 'Vous pouvez parcourir le catalogue en ligne et nous contacter sur WhatsApp pour confirmer votre commande, le stock et la livraison.',
            en: 'Browse the online catalog and contact us on WhatsApp to confirm your order, stock and delivery.',
          },
          {
            fr: 'Nous livrons notamment à Douala et Yaoundé. Notre équipe vous confirme les modalités selon votre adresse.',
            en: 'We deliver in Douala and Yaoundé, among other locations. Our team confirms the arrangements for your address.',
          },
        ],
      },
    ],
  },
  faq: {
    title: { fr: 'Questions fréquentes', en: 'Frequently asked questions' },
    intro: {
      fr: 'Livraison, pointures, paiement, retours : les réponses aux questions les plus posées.',
      en: 'Delivery, sizes, payment, returns: answers to the most common questions.',
    },
    sections: [
      {
        title: { fr: "Besoin d'une autre réponse ?", en: 'Need another answer?' },
        paragraphs: [
          {
            fr: 'Notre service client répond du lundi au samedi, de 8 h à 18 h. Écrivez-nous depuis la page contact : nous répondons sous 24 heures ouvrées.',
            en: 'Our customer service answers Monday to Saturday, 8 am to 6 pm. Write to us from the contact page: we reply within 24 working hours.',
          },
        ],
      },
    ],
    faq: [
      {
        question: {
          fr: 'Quels sont les délais de livraison ?',
          en: 'What are the delivery times?',
        },
        answer: {
          fr: 'À Douala et Yaoundé, la livraison prend 24 à 48 heures. Dans les autres villes du Cameroun, comptez 2 à 5 jours ouvrés.',
          en: 'In Douala and Yaoundé, delivery takes 24 to 48 hours. In other Cameroon cities, allow 2 to 5 working days.',
        },
      },
      {
        question: { fr: 'Comment choisir ma pointure ?', en: 'How do I choose my size?' },
        answer: {
          fr: 'Mesurez votre pied en centimètres et reportez la mesure dans le guide des tailles. Entre deux pointures, prenez la plus grande.',
          en: 'Measure your foot in centimetres and match it in the size guide. Between two sizes, choose the larger one.',
        },
      },
      {
        question: {
          fr: 'Quels moyens de paiement acceptez-vous ?',
          en: 'Which payment methods do you accept?',
        },
        answer: {
          fr: 'La commande est initiée sur WhatsApp. Notre équipe confirme le stock, la livraison et le montant final avec vous.',
          en: 'Orders start on WhatsApp. Our team confirms availability, delivery and the final amount with you.',
        },
      },
      {
        question: { fr: 'Puis-je échanger un article ?', en: 'Can I exchange an item?' },
        answer: {
          fr: "Oui, sous 7 jours après réception, si l'article n'a pas été porté et garde son emballage d'origine. Les frais de retour sont à votre charge.",
          en: 'Yes, within 7 days of receipt, if the item has not been worn and keeps its original packaging. Return costs are yours.',
        },
      },
      {
        question: { fr: 'Comment suivre ma commande ?', en: 'How do I track my order?' },
        answer: {
          fr: 'Un numéro de commande vous est envoyé par e-mail et par WhatsApp. Il permet de suivre la préparation puis la livraison.',
          en: 'You receive an order number by email and WhatsApp. It lets you follow preparation and delivery.',
        },
      },
      {
        question: { fr: 'Les articles sont-ils authentiques ?', en: 'Are the items authentic?' },
        answer: {
          fr: "Oui. Chaque paire est contrôlée avant l'envoi. Les articles de gamme haute portent un badge de certification Allz.",
          en: 'Yes. Every pair is checked before shipping. High-end items carry an Allz certification badge.',
        },
      },
    ],
  },

  guide: {
    title: { fr: 'Guide des tailles', en: 'Size guide' },
    intro: {
      fr: 'Trois étapes simples pour trouver la bonne pointure du premier coup.',
      en: 'Three simple steps to find the right size the first time.',
    },
    sections: [
      {
        title: { fr: 'Mesurer son pied', en: 'Measure your foot' },
        paragraphs: [
          {
            fr: "Posez une feuille au sol, le talon contre un mur. Tenez-vous debout et marquez l'extrémité du orteil le plus long. Mesurez la distance en centimètres.",
            en: 'Place a sheet on the floor with your heel against a wall. Stand up and mark the tip of your longest toe. Measure the distance in centimetres.',
          },
          {
            fr: 'Faites la mesure en fin de journée : le pied est légèrement plus large à ce moment.',
            en: 'Measure at the end of the day: the foot is slightly wider then.',
          },
        ],
      },
      {
        title: { fr: 'Choisir sa pointure', en: 'Pick your size' },
        paragraphs: [
          {
            fr: 'De 23 cm à 26 cm : pointures 36 à 42. De 26 cm à 29 cm : pointures 42 à 46. Entre deux mesures, prenez toujours la pointure supérieure.',
            en: 'From 23 cm to 26 cm: sizes 36 to 42. From 26 cm to 29 cm: sizes 42 to 46. Between two measurements, always take the larger size.',
          },
          {
            fr: 'Pour les modèles à talon, ajoutez une demi-pointure si vous hésitez. Pour les sneakers, la pointure habituelle convient.',
            en: 'For heels, add half a size if you are unsure. For sneakers, your usual size fits.',
          },
        ],
      },
      {
        title: { fr: "Conseils d'entretien", en: 'Care tips' },
        paragraphs: [
          {
            fr: "Nettoyez le cuir avec un chiffon doux et légèrement humide. Laissez sécher à l'air libre, jamais près d'une source de chaleur.",
            en: 'Clean leather with a soft, slightly damp cloth. Let it dry in the open air, never near a heat source.',
          },
          {
            fr: 'Rangez les paires avec des embauchoirs pour garder la forme. Aérez-les 24 heures après une journée de port.',
            en: 'Store pairs with shoe trees to keep their shape. Air them for 24 hours after a day of wear.',
          },
        ],
      },
    ],
  },

  livraison: {
    title: { fr: 'Livraison et retours', en: 'Delivery and returns' },
    intro: {
      fr: "Zones, délais, frais et retours : tout ce qu'il faut savoir avant de commander.",
      en: 'Zones, times, fees and returns: everything to know before ordering.',
    },
    sections: [
      {
        title: { fr: 'Zones desservies', en: 'Delivery zones' },
        paragraphs: [
          {
            fr: 'Nous livrons dans tout le Cameroun. Douala et Yaoundé sont desservies chaque jour. Les autres villes sont livrées par nos partenaires régionaux.',
            en: 'We deliver across Cameroon. Douala and Yaoundé are served every day. Other cities are delivered by our regional partners.',
          },
        ],
      },
      {
        title: { fr: 'Délais et frais', en: 'Times and fees' },
        paragraphs: [
          {
            fr: "Douala et Yaoundé : 24 à 48 heures, 1 500 FCFA. Autres villes : 2 à 5 jours ouvrés, 2 500 FCFA. La livraison est offerte dès 50 000 FCFA d'achat.",
            en: 'Douala and Yaoundé: 24 to 48 hours, 1,500 FCFA. Other cities: 2 to 5 working days, 2,500 FCFA. Delivery is free from 50,000 FCFA of purchase.',
          },
          {
            fr: 'Le livreur vous appelle avant de passer. Vérifiez le colis devant lui et signalez tout problème sur place.',
            en: 'The courier calls you before arriving. Check the parcel in front of them and report any problem on the spot.',
          },
        ],
      },
      {
        title: { fr: 'Retours et échanges', en: 'Returns and exchanges' },
        paragraphs: [
          {
            fr: "Vous avez 7 jours après réception pour demander un échange ou un remboursement. L'article doit être non porté, dans son emballage d'origine.",
            en: 'You have 7 days after receipt to ask for an exchange or refund. The item must be unworn, in its original packaging.',
          },
          {
            fr: "Envoyez une photo de l'article et votre numéro de commande depuis la page contact. Nous organisons le retour sous 48 heures.",
            en: 'Send a photo of the item and your order number from the contact page. We arrange the return within 48 hours.',
          },
        ],
      },
    ],
  },

  conditions: {
    title: { fr: 'Conditions générales de vente', en: 'Terms and conditions' },
    intro: {
      fr: "Les règles qui s'appliquent à chaque commande passée sur Allz.",
      en: 'The rules that apply to every order placed on Allz.',
    },
    sections: [
      {
        title: { fr: 'Commandes', en: 'Orders' },
        paragraphs: [
          {
            fr: 'Toute commande vaut acceptation des présentes conditions. Les prix sont affichés en francs CFA, toutes taxes comprises, hors frais de livraison.',
            en: 'Any order means acceptance of these terms. Prices are shown in CFA francs, all taxes included, excluding delivery fees.',
          },
          {
            fr: 'Une commande est confirmée après échange avec notre équipe sur WhatsApp. Si un article est indisponible, nous vous prévenons avant la livraison.',
            en: 'An order is confirmed after you coordinate with our team on WhatsApp. If an item is unavailable, we tell you before delivery.',
          },
        ],
      },
      {
        title: { fr: 'Commande et paiement', en: 'Order and payment' },
        paragraphs: [
          {
            fr: 'Le site ne collecte pas de paiement. Les modalités de règlement sont convenues avec le client sur WhatsApp.',
            en: 'The website does not collect payments. Payment arrangements are agreed with the customer on WhatsApp.',
          },
        ],
      },
      {
        title: { fr: 'Responsabilité', en: 'Liability' },
        paragraphs: [
          {
            fr: "Allz ne peut être tenu responsable d'un retard lié à une adresse incorrecte ou à l'absence du client au moment de la livraison.",
            en: "Allz cannot be held responsible for a delay caused by a wrong address or the customer's absence at delivery.",
          },
        ],
      },
    ],
  },

  confidentialite: {
    title: { fr: 'Politique de confidentialité', en: 'Privacy policy' },
    intro: {
      fr: 'Quelles données nous utilisons, pourquoi, et comment les supprimer.',
      en: 'Which data we use, why, and how to delete it.',
    },
    sections: [
      {
        title: { fr: 'Données collectées', en: 'Data collected' },
        paragraphs: [
          {
            fr: 'Nom, e-mail, numéro de téléphone et adresse de livraison. Ces données servent uniquement à traiter la commande et à vous informer de son suivi.',
            en: 'Name, email, phone number and delivery address. This data is only used to process the order and keep you informed of its progress.',
          },
        ],
      },
      {
        title: { fr: 'Durée de conservation', en: 'Retention period' },
        paragraphs: [
          {
            fr: 'Les informations de commande sont conservées trois ans pour la garantie et la comptabilité. Vous pouvez demander leur suppression à tout moment.',
            en: 'Order information is kept for three years for warranty and accounting. You can ask for its deletion at any time.',
          },
        ],
      },
      {
        title: { fr: 'Vos droits', en: 'Your rights' },
        paragraphs: [
          {
            fr: 'Vous pouvez accéder à vos données, les corriger ou les supprimer depuis la page contact. Nous répondons sous 30 jours.',
            en: 'You can access, correct or delete your data from the contact page. We reply within 30 days.',
          },
          {
            fr: "Aucune donnée n'est revendue. Les prestataires de livraison reçoivent seulement les informations nécessaires à leur mission.",
            en: 'No data is resold. Delivery providers only receive the information needed for their task.',
          },
        ],
      },
    ],
  },
};

/** Lecture d'une page d'information. Remplacer le corps par un fetch CMS. */
export function getInfoPage(slug: InfoSlug): InfoPageContent {
  return infoPages[slug];
}
