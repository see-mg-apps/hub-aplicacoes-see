import {
  Bug,
  Boxes,
  Workflow,
  UserRound,
  Check,
  ShieldCheck,
  ArrowUpRight,
  Settings2,
} from "lucide-react";
import type { Application } from "../types";

/** Ilustrações vetoriais locais. O nome e a descrição do card fornecem o texto acessível. */
export function ApplicationArtwork({ icon }: { icon: Application["icon"] }) {
  return (
    <div className={`artwork-stage artwork-${icon}`} aria-hidden="true">
      <div className="application-artwork">
        <span className="artwork-orbit" />
        <span className="artwork-spark spark-a" />
        <span className="artwork-spark spark-b" />
        {icon === "bug" ? (
          <div className="artwork-window">
            <div className="window-toolbar">
              <i />
              <i />
              <i />
              <span />
            </div>
            <div className="monitor-layout">
              <span className="monitor-sidebar" />
              <div className="monitor-content">
                <span className="monitor-line" />
                <div className="bug-emblem">
                  <Bug size={35} strokeWidth={1.6} />
                </div>
                <span className="monitor-line short" />
              </div>
            </div>
            <span className="artwork-float float-alert">
              !<span />
            </span>
            <span className="artwork-float float-check">
              <Check size={17} />
            </span>
          </div>
        ) : icon === "boxes" ? (
          <div className="inventory-art">
            <div className="inventory-sheet">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="box-emblem">
              <Boxes size={61} strokeWidth={1.3} />
            </div>
            <span className="artwork-float float-check">
              <Check size={17} />
            </span>
            <span className="inventory-tab" />
          </div>
        ) : icon === "school" ? (
          <div className="flow-art">
            <div className="flow-path" />
            <div className="flow-node node-one">
              <Settings2 size={21} />
            </div>
            <div className="flow-node node-main">
              <Workflow size={43} strokeWidth={1.5} />
            </div>
            <div className="flow-node node-end">
              <ArrowUpRight size={24} />
            </div>
            <span className="flow-pill">
              <i />
              <i />
              <i />
            </span>
          </div>
        ) : icon === "dashboard" ? (
          <svg
            width="132"
            height="112"
            viewBox="0 0 132 112"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="10" y="9" width="112" height="80" rx="10" fill="white" />
            <path d="M11 24h110M20 17h1m7 0h1m7 0h1" />
            <path
              d="M16 56l11-7 9 1 5-8 6 1 2-12 8 3 7-4 9 6 9 2-6 7 2 5-7 5-2 10-11 4-8 9-3-10-8-4-2-6-9-3z"
              fill="#bce5d7"
              stroke="#539888"
              strokeWidth="2"
            />
            <circle
              cx="57"
              cy="57"
              r="4"
              fill="currentColor"
              stroke="white"
              strokeWidth="2"
            />
            <path d="M87 48l8-8 7 3 10-11m-8 0h8v8" stroke="#539888" />
            <path d="M89 70V59m10 11V54m10 16V49" strokeWidth="6" />
            <g transform="rotate(-6 40 85)">
              <rect
                x="20"
                y="68"
                width="40"
                height="34"
                rx="8"
                fill="#def1ea"
                stroke="white"
              />
              <circle cx="40" cy="85" r="11" stroke="#65ad98" strokeWidth="6" />
              <path
                d="M40 74a11 11 0 0 1 11 11"
                strokeWidth="6"
                strokeLinecap="butt"
              />
            </g>
            <circle cx="103" cy="88" r="17" fill="#539888" stroke="white" />
            <path
              d="M109 81h-9a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 1 0 7h-9m6-17v20"
              stroke="white"
              strokeWidth="2.5"
            />
          </svg>
        ) : icon === "banknote" ? (
          <svg
            width="132"
            height="112"
            viewBox="0 0 132 112"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <g transform="rotate(9 85 49)">
              <rect
                x="51"
                y="7"
                width="68"
                height="84"
                rx="8"
                fill="white"
                strokeOpacity=".35"
                strokeWidth="1"
              />
              <path
                d="M65 23h40M65 33h26"
                strokeOpacity=".22"
                strokeWidth="4"
              />
              <path d="M76 48h29l-6-6m6 19H76l6 6" />
            </g>
            <g transform="rotate(-9 44 73)">
              <rect
                x="5"
                y="46"
                width="78"
                height="54"
                rx="10"
                fill="#f4dfb9"
                stroke="white"
                strokeWidth="2"
              />
              <rect x="13" y="54" width="62" height="38" rx="5" />
              <circle cx="44" cy="73" r="11" fill="white" />
              <path d="M22 73h2m40 0h2" />
            </g>
            <circle
              cx="104"
              cy="86"
              r="17"
              fill="currentColor"
              stroke="white"
              strokeWidth="2"
            />
            <path d="m97 86 5 5 9-10" stroke="white" />
          </svg>
        ) : (
          <div className="identity-art">
            <div className="identity-card">
              <span className="identity-photo">
                <UserRound size={36} strokeWidth={1.5} />
              </span>
              <span className="identity-line" />
              <span className="identity-line short" />
              <span className="identity-dots">••••••</span>
            </div>
            <span className="artwork-float identity-shield">
              <ShieldCheck size={30} strokeWidth={1.5} />
            </span>
            <span className="identity-badge">
              <Check size={12} />
            </span>
          </div>
        )}
      </div>
      <span className="artwork-corner">SEE / ADM</span>
    </div>
  );
}
