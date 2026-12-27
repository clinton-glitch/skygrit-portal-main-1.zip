/* The questions and answers from the Skygrit FAQ document. The FAQ section and the chat assistant both use this list,
   so change an answer here and it changes in both places. */
export type Faq = { q: string; a: string[]; list?: string[]; after?: string };

export const faqGroups: { title: string; short: string; items: Faq[] }[] = [
  {
    "title": "About Skygrit",
    "short": "About Skygrit",
    "items": [
      {
        "q": "What is Skygrit?",
        "a": [
          "Skygrit is an airline-facing disruption management and passenger recovery platform that helps airlines manage post-booking operations when flight disruptions occur. It coordinates passenger requests, recovery options and operational workflows, helping airlines improve passenger experience, maintain operational visibility and protect revenue."
        ]
      },
      {
        "q": "What problem does Skygrit solve?",
        "a": [
          "Flight disruptions often create additional pressure on airline operations and customer support teams. Passengers need timely information and access to recovery options, while airlines need visibility and control over how requests are handled.",
          "Skygrit brings these processes together in one platform, helping airlines coordinate disruption-related activities more efficiently."
        ]
      },
      {
        "q": "What types of flight disruptions does Skygrit support?",
        "a": [
          "Skygrit is designed to support workflows associated with:"
        ],
        "list": [
          "Flight cancellations",
          "Flight delays",
          "Rebooking and rerouting",
          "Passenger reprotection",
          "Refund requests",
          "Compensation requests",
          "Accommodation and other passenger assistance"
        ],
        "after": "The availability of each workflow depends on the airline's configuration and supported integrations."
      },
      {
        "q": "Does Skygrit replace an airline's existing systems?",
        "a": [
          "No. Skygrit is designed to complement existing airline infrastructure. It acts as a disruption management and workflow orchestration layer, working alongside systems such as passenger service systems, reservation platforms, ticketing systems and other operational applications."
        ]
      },
      {
        "q": "Who uses Skygrit?",
        "a": [
          "Skygrit is primarily designed for airlines and their operational teams, including customer service, airport operations, commercial, finance and management teams. Passengers can also interact with the platform through the passenger-facing experience made available by their airline."
        ]
      }
    ]
  },
  {
    "title": "Passenger Experience",
    "short": "Passengers",
    "items": [
      {
        "q": "How does Skygrit help passengers during a disruption?",
        "a": [
          "Skygrit gives passengers a structured way to access available recovery options, submit requests and track their progress. Instead of relying entirely on manual communication with customer support, passengers can use the available self-service experience to understand and manage their disruption-related requests."
        ]
      },
      {
        "q": "Do passengers need to contact the airline to request a refund or rebooking?",
        "a": [
          "Where the airline has enabled the relevant Skygrit workflow, passengers can submit eligible requests through the passenger interface. Requests requiring additional review or approval may still be handled by the airline's authorised team."
        ]
      },
      {
        "q": "Can passengers choose their preferred recovery option?",
        "a": [
          "Passengers can select from the options made available by the airline, subject to their booking details, applicable policies, eligibility conditions and operational availability."
        ]
      },
      {
        "q": "Can passengers track their requests?",
        "a": [
          "Yes. Skygrit is designed to provide request references and status visibility, allowing passengers to follow the progress of their submissions."
        ]
      },
      {
        "q": "Does Skygrit determine passenger refund entitlements?",
        "a": [
          "Skygrit evaluates requests against the airline's configured policies and applicable eligibility rules. The airline remains responsible for defining its policies and ensuring that they comply with applicable regulatory requirements and passenger rights."
        ]
      },
      {
        "q": "Does using Skygrit guarantee an instant refund?",
        "a": [
          "No. Refund timelines depend on the airline's approved refund policy, the payment provider's processing capabilities and the applicable fulfilment process. Skygrit helps coordinate and track the workflow but does not independently guarantee payment timelines."
        ]
      }
    ]
  },
  {
    "title": "Airline Operations and Revenue Protection",
    "short": "Operations and revenue",
    "items": [
      {
        "q": "How does Skygrit help airline customer support teams?",
        "a": [
          "Skygrit helps reduce repetitive manual handling by providing a structured channel for passenger requests, automated policy evaluation, request tracking and operational visibility. This allows support teams to focus more attention on cases requiring human intervention."
        ]
      },
      {
        "q": "How does Skygrit improve operational recovery?",
        "a": [
          "By bringing disruption-related requests and recovery workflows into one platform, Skygrit helps airline teams coordinate actions, monitor outstanding cases and manage recovery processes with greater visibility."
        ]
      },
      {
        "q": "How does Skygrit support revenue protection?",
        "a": [
          "Disruptions can lead to avoidable refund requests, lost bookings and additional operational costs. By helping airlines present and coordinate eligible alternatives such as rebooking and reprotection, Skygrit supports opportunities to retain bookings and protect revenue while respecting passenger entitlements."
        ]
      },
      {
        "q": "Can airlines control the options passengers see?",
        "a": [
          "Yes. Airlines can configure available disruption options, policies, eligibility conditions and approval requirements. The passenger experience reflects the options enabled by the airline and applicable to each booking."
        ]
      },
      {
        "q": "Can Skygrit support different passenger categories and customer segments?",
        "a": [
          "Yes. The platform is designed to support configurable customer segments, fare categories, booking channels, passenger types and other relevant business conditions. This allows airlines to apply different service and recovery workflows where appropriate."
        ]
      },
      {
        "q": "Can Skygrit support airlines that sell tickets through travel agencies and other third-party channels?",
        "a": [
          "Skygrit is designed to support post-booking workflows across direct and indirect distribution channels, including online travel agencies, corporate travel managers, aggregators and strategic partners. The specific functionality depends on the airline's configuration and available integrations."
        ]
      },
      {
        "q": "Can Skygrit generate additional revenue for airlines?",
        "a": [
          "Skygrit is designed to support opportunities beyond direct ticket sales. Through API-enabled partner access and standardised post-booking workflows, airlines can explore commercial models that generate shared revenue from third-party usage, subject to agreed partner and commercial arrangements."
        ]
      }
    ]
  },
  {
    "title": "Technology, Integration and Security",
    "short": "Technology and security",
    "items": [
      {
        "q": "Does Skygrit integrate with existing airline systems?",
        "a": [
          "Skygrit is designed to integrate with airline systems and external service providers through APIs and other supported integration methods. Integration requirements depend on the airline's existing technology environment and the capabilities of its system providers."
        ]
      },
      {
        "q": "What information does Skygrit require to process a passenger request?",
        "a": [
          "Depending on the workflow, Skygrit may require booking references, passenger verification details, flight information, ticket conditions, fare information and relevant disruption data. The exact information required depends on the airline's systems, policies and integration arrangements."
        ]
      },
      {
        "q": "Can Skygrit automatically process passenger requests?",
        "a": [
          "Skygrit supports configurable workflows that can be automated or routed for manual review. Airlines determine which actions can be processed automatically and which require approval from authorised personnel."
        ]
      },
      {
        "q": "How does Skygrit protect passenger information?",
        "a": [
          "Skygrit is designed with access controls, role-based permissions and auditability in mind. Data protection, encryption, retention and other security requirements are addressed as part of the platform's implementation and integration with each airline."
        ]
      },
      {
        "q": "Does Skygrit process passenger payments directly?",
        "a": [
          "Skygrit is designed to coordinate payment-related workflows through the airline's designated payment partners and authorised financial infrastructure. It does not independently act as the airline's bank or payment provider."
        ]
      }
    ]
  },
  {
    "title": "Partnership and Deployment",
    "short": "Getting started",
    "items": [
      {
        "q": "How can an airline get started with Skygrit?",
        "a": [
          "Airlines can engage with the Skygrit team to discuss their operational requirements, existing systems and disruption management processes. From there, both teams can identify suitable workflows, integration requirements and an appropriate implementation approach."
        ]
      },
      {
        "q": "Does Skygrit offer pilot programmes?",
        "a": [
          "Yes. Skygrit can explore pilot engagements with airlines to validate specific workflows, assess operational value and gather feedback before broader deployment. Pilot scope, duration and commercial terms are agreed with the participating airline."
        ]
      },
      {
        "q": "How much does Skygrit cost?",
        "a": [
          "Pricing depends on the airline's requirements, selected capabilities, integration scope, usage and commercial arrangement. Airlines can contact our team to discuss an appropriate engagement model."
        ]
      },
      {
        "q": "Can Skygrit be customised for individual airlines?",
        "a": [
          "Yes. Skygrit is designed to accommodate airline-specific policies, business units, passenger segments, workflows and operational requirements. Configuration and integration scope are agreed during implementation."
        ]
      },
      {
        "q": "How can an airline or aviation partner work with Skygrit?",
        "a": [
          "Airlines, travel technology providers, online travel agencies, corporate travel managers and other aviation partners can contact the Skygrit team to explore integration, distribution and strategic partnership opportunities."
        ]
      }
    ]
  }
];

export const allFaqs = faqGroups.flatMap((g) => g.items);
