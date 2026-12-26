"use client";

import { FilmStrip, Sparkle, UserFocus, HouseLine, ArrowsClockwise, Chats } from "@phosphor-icons/react";
import { services, serviceWorkflows } from "@/lib/site-config";
import { ScrollReveal } from "./ScrollReveal";
const iconMap: Record<string, typeof FilmStrip> = {
  film: FilmStrip,
  sparkle: Sparkle,
  user: UserFocus,
  house: HouseLine,
  repeat: ArrowsClockwise,
  chat: Chats,
};

export function Services() {
  return (
    <section className="section services-section" id="services" aria-labelledby="services-heading">
      <div className="container">
        <div className="services-layout">
          <ScrollReveal className="services-intro">
            <h2 id="services-heading">From footage or script to the <span className="services-highlight">final cut</span></h2>
            {serviceWorkflows.map((workflow) => (
              <div key={workflow.title} className="service-workflow">
                <h3 className="service-workflow-title">{workflow.title}</h3>
                <p className="service-workflow-description"><strong>{workflow.input}</strong> {workflow.description}</p>
              </div>
            ))}
          </ScrollReveal>
          <div className="services-bento">
            {services.map((service, index) => {
              const Icon = iconMap[service.icon];
              return (
                <ScrollReveal key={service.title} delay={index * 65}>
                  <article className="service-card">
                    <div className="service-card-heading">
                      <Icon className="service-card-icon" aria-hidden="true" />
                      <h3 className="service-card-title">{service.title}</h3>
                    </div>
                    <p className="service-card-description">{service.description}</p>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
