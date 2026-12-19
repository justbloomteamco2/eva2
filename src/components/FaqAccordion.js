"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

export default function FaqAccordion({ eyebrow = "Frequently asked", title = "Quick answers.", items = [], id = "faq" }) {
  const [openIndex, setOpenIndex] = useState(0);

  if (!items.length) return null;

  return (
    <section className="faq-section section-pad" id={id} aria-labelledby={`${id}-title`}>
      <div className="faq-section__intro">
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={`${id}-title`}>{title}</h2>
      </div>
      <div className="faq-list">
        {items.map((item, index) => {
          const isOpen = openIndex === index;
          return (
            <article className={`faq-item${isOpen ? " is-open" : ""}`} key={item.question}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`${id}-panel-${index}`}
                  id={`${id}-trigger-${index}`}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                >
                  <span>{item.question}</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </button>
              </h3>
              <div
                id={`${id}-panel-${index}`}
                role="region"
                aria-labelledby={`${id}-trigger-${index}`}
                hidden={!isOpen}
              >
                <p>{item.answer}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
