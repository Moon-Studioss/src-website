// About, contact and the policy pages (/info/<slug>), linked in the footer. Razorpay asks for these.
// Same rule as the FAQ: only what the shop really does today. Change how something works, change it here too.
// TODO(client): full business name and address, phone, days to report a wrong or damaged part, who pays for a return, delivery days.
export const UPDATED = "27 December 2026";

export type InfoPage = { slug: string; title: string; intro: string; policy?: boolean; sections: { h: string; text: string[] }[] };

export const INFO_PAGES: InfoPage[] = [
  {
    slug: "about", title: "About us",
    intro: "SRC e-solutions is in Vijayawada. We sell electronic parts and 3D prints, and we build projects for students.",
    sections: [
      { h: "The shop", text: ["Sensors, boards, motors, displays and other parts for school and college projects, plus 3D-printed cases, mounts and chassis. You can order without an account."] },
      { h: "Projects we build", text: ["We build working projects for school students (Class 6 to 12) and for B.Tech and Diploma students. Send your idea, deadline and budget with the form. If we can take it, we call or WhatsApp you, and we agree on the price before any work starts."] },
    ],
  },
  {
    slug: "contact", title: "Contact us",
    intro: "Have your order ID or project code ready if you have one. It helps us find you faster.",
    sections: [
      { h: "About an order", text: ["Message us with your order ID. It starts with SRC-ORD. You can also see where your order is on the Track page at any time."] },
      { h: "About a project", text: ["To start a new project, use the Build a project form. If you have already sent one, your code starts with SRC-PRJ."] },
    ],
  },
  {
    slug: "shipping", title: "Shipping", policy: true,
    intro: "How your parts get to you, and what it costs.",
    sections: [
      { h: "Delivery cost", text: ["When we have a set delivery price, the checkout shows it and adds it to your total. When it says “Not added yet”, we tell you the cost on the phone. In both cases we call you to confirm before anything is sent, and you can cancel on that call and pay nothing."] },
      { h: "When it is sent", text: ["We pack your order after you confirm it on the phone. For how long delivery takes to your PIN code, ask us on the same call."] },
      { h: "Tracking", text: ["The Track page shows when your parcel is with the courier. The courier name and tracking number appear there once we have added them."] },
      { h: "Your address", text: ["The courier uses the address and phone number you typed at checkout. If something is wrong, message us before the parcel is sent."] },
    ],
  },
  {
    slug: "refunds", title: "Refunds and cancellation", policy: true,
    intro: "What to do when you change your mind, or when something is wrong with your order.",
    sections: [
      { h: "Cancel an order", text: ["Message us with your order ID before the parcel is sent, and we cancel it. If you have already paid, we send your money back. The Track page shows when the refund was sent."] },
      { h: "Wrong, damaged or missing part", text: ["Message us as soon as you open the parcel, with your order ID and clear photos of the part and the packing. We check it and agree with you on how to put it right. Please don't send anything back before we reply."] },
      { h: "If we can't send your order", text: ["Sometimes a part runs out, or a courier can't reach your address. We tell you and cancel the order. If you have already paid, we send your money back."] },
      { h: "Projects we build for you", text: ["Each project is made for one student, so its price, payment steps and what happens if you cancel are agreed with you before the work starts."] },
    ],
  },
  {
    slug: "privacy", title: "Privacy", policy: true,
    intro: "What we ask for, why we need it, and who else sees it.",
    sections: [
      { h: "What we collect", text: [
        "When you order: your name, phone number, email, delivery address and the items you bought.",
        "When you send a project: your name, school or college, phone number, email, project details, and a file if you attach one.",
      ] },
      { h: "What we use it for", text: ["To deliver your order, to reply to your project request, and to keep a record of sales. We don't sell your details, and there are no adverts on this site."] },
      { h: "Who else sees it", text: [
        "The courier gets your name, address and phone number.",
        "The companies that run our website, database and file storage keep the data for us.",
        "Your PIN code, and nothing else, is sent to a postal lookup service to fill in your city and state.",
      ] },
      { h: "What stays on your device", text: ["Your cart, your delivery details and an unfinished project form are saved in your own browser, so you don't have to type them again. Clear your browser data to remove them."] },
      { h: "How long we keep it", text: ["Requests we don't take are deleted automatically after a while. We keep orders and the projects we build as our records. To see, correct or delete your details, message us."] },
      { h: "Tracking codes", text: ["Anyone who has your code can see the status, and the items in an order or the title of a project. They can't see your name, phone number or address. Share your code only with people you trust."] },
    ],
  },
  {
    slug: "terms", title: "Terms and conditions", policy: true,
    intro: "The rules for using this website, ordering parts and asking us to build a project.",
    sections: [
      { h: "Orders", text: ["An order is confirmed when we tell you so on the phone. We may cancel an order if a part is out of stock, the price on the site was clearly wrong, or we can't reach you."] },
      { h: "Prices and payment", text: ["Prices are in Indian rupees. The checkout shows which ways to pay are open. The delivery cost is added to the price of the items, and you know it before we send anything."] },
      { h: "Using the parts", text: ["Check the voltage, pins and ratings of a part before you connect it. School students should work with an adult when they use batteries, mains power or tools."] },
      { h: "Projects", text: ["Sending the form is a request, not an order. We choose which projects we can take. What you get, the price and the deadline are agreed with you before we start. You can send one request every 4 months with the same phone number or email."] },
      { h: "Photos and descriptions", text: ["We try to keep photos and details correct, but a part can look slightly different from its photo. If you are not sure that a part fits your project, ask us first."] },
    ],
  },
];
