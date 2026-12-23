import React, { useState } from "react";
import LazyMount from "../../pages/components/LazyMount";
import ifsilenceMp4 from "../../media/ifsilence.mp4";
import protiumMp4 from "../../media/protium.mp4";
import waterMp4 from "../../media/water.mp4";
import asingleMp4 from "../../media/asingle.mp4";
import sassafrassMp4 from "../../media/sassafrass.mp4";
import fractalMp4 from "../../media/fractal.mp4";
import freewillfinalMp4 from "../../media/freewillfinal.mp4";
import movingforwardMp4 from "../../media/movingforward.mp4";
import ydkmnMp4 from "../../media/ydkmn.mp4";
import iammmwMp4 from "../../media/iammmw.mp4";
import daytripperMp4 from "../../media/day_tripper.mp4";
import bachcelloMp4 from "../../media/bachcello.mp4";
import likemonkMp4 from "../../media/likemonk.mp4";
import ttrolleyMp4 from "../../media/TTrolley.mp4";

// Isolated copy of the live album markup. Side B starts with Moving Forward.
export const tracks = [
  { src: ifsilenceMp4, title: "if silence exists then where is it?", id: "ifsilence" },
  { src: protiumMp4, title: "protium", id: "protium" },
  { src: waterMp4, title: "are we all water?", id: "water" },
  { src: asingleMp4, title: "a single petal of a rose - Duke Ellington", id: "asingle" },
  { src: sassafrassMp4, title: "Sassafrass", id: "sassafrass" },
  { src: fractalMp4, title: "Fractal", id: "fractal" },
  { src: freewillfinalMp4, title: "my argument for free will", id: "freewillfinal" },
  { src: movingforwardMp4, title: "Moving Forward", id: "movingforward" },
  { src: ydkmnMp4, title: "you dont know my name - Alicia Keys", id: "ydkmn" },
  { src: iammmwMp4, title: "its a mans mans mans world - James Brown", id: "iammmw" },
  { src: daytripperMp4, title: "day tripper - Lennon & McCartney", id: "daytripper" },
  { src: bachcelloMp4, title: "Sarabande in G - Johann Sebastian Bach", id: "bachcello" },
  { src: likemonkMp4, title: "Like Monk", id: "likemonk" },
  { src: ttrolleyMp4, title: "Tour-Trolley", id: "ttrolley" },
];

export default function SelfTitled() {
  const [videoError, setVideoError] = useState<{ [key: string]: boolean }>({});
  const [albumOpen, setAlbumOpen] = useState(false);

  const sectionStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: 800,
    marginLeft: "auto",
    marginRight: "auto",
    boxSizing: "border-box",
  };

  const videoPlaceholder = (
    <div
      style={{
        width: "100%",
        maxWidth: 650,
        aspectRatio: "1 / 1",
        borderRadius: 8,
        margin: "0 auto",
        background: "#000",
        opacity: 0.08,
      }}
    />
  );

  const renderVideo = (src: string, title: string, keyName: string) => (
    <LazyMount
      key={keyName}
      placeholder={videoPlaceholder}
      rootMargin="900px 0px"
    >
      <div
        className="home-track"
        style={{
          width: "100%",
          textAlign: "center",
        }}
      >
        <p
          style={{
            marginBottom: 14,
            textAlign: "center",
          }}
        >
          {title}
        </p>

        <video
          src={src}
          controls
          preload="metadata"
          playsInline
          aria-label={title}
          onError={() =>
            setVideoError((prev) => ({
              ...prev,
              [keyName]: true,
            }))
          }
          style={{
            width: "100%",
            maxWidth: 650,
            aspectRatio: "1 / 1",
            backgroundColor: "#000",
            objectFit: "contain",
            display: "block",
            margin: "0 auto",
          }}
        />

        {videoError[keyName] && (
          <p
            style={{
              marginTop: 10,
              textAlign: "center",
            }}
          >
            Could not load the video. <a href={src}>Open video</a>
          </p>
        )}
      </div>
    </LazyMount>
  );

  const renderSideDivider = () => (
    <div
      className="home-side"
      style={{
        ...sectionStyle,
        marginTop: 30,
        marginBottom: 10,
        textAlign: "center",
      }}
    >
      <p
        style={{
          marginBottom: 10,
          fontSize: 12,
          letterSpacing: 1,
          textTransform: "uppercase",
          fontWeight: 600,
        }}
      >
        A Side
      </p>

      <div className="home-side-divider" />

      <p
        style={{
          marginTop: 10,
          fontSize: 12,
          letterSpacing: 1,
          textTransform: "uppercase",
          fontWeight: 600,
        }}
      >
        B Side
      </p>

      <div style={{ height: 24 }} />
    </div>
  );

  return (
    <>
      <div className="home-album">
        <button
          type="button"
          onClick={() => setAlbumOpen((prev) => !prev)}
          aria-expanded={albumOpen}
        >
          <span>Self Titled — debut album</span>

          <span
            style={{
              fontSize: 24,
              lineHeight: 1,
            }}
          >
            {albumOpen ? "−" : "+"}
          </span>
        </button>
      </div>

      {/* ========================= */}
      {/* PREVIOUS ALBUM */}
      {/* ========================= */}

      {albumOpen && (
        <div
          className="home-tracklist"
          style={{
            ...sectionStyle,
          }}
        >
          <div
            style={{
              width: "100%",
              marginTop: 20,
              marginBottom: 50,
              textAlign: "center",
            }}
          >
            <img
              src="/selftitled.png"
              alt="Self Titled album artwork"
              style={{
                width: "100%",
                maxWidth: 600,
                height: "auto",
                display: "block",
                margin: "0 auto",
              }}
            />
          </div>

          <div className="home-album-intro">
            <h2>
              a listening experience not found on streaming services
            </h2>
          </div>

          {tracks.map(({ src, id, title }) => (
            <React.Fragment key={id}>
              {id === "movingforward" && renderSideDivider()}
              {renderVideo(src, title, id)}
            </React.Fragment>
          ))}
          <div
            className="home-credits"
            style={{
              ...sectionStyle,
              marginTop: 48,
              marginBottom: 70,
              fontSize: 14,
              lineHeight: 1.6,
              textAlign: "center",
            }}
          >
            <p
              style={{
                fontStyle: "italic",
                marginBottom: 20,
              }}
            >
              Mixing and Mastering — Josh Wurz
            </p>

            <p
              style={{
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              Fractal — 2025 Pitt Jazz Composers Concert
            </p>

            <p style={{ margin: 0 }}>
              Conductor — Joe Pearson
            </p>

            <p style={{ margin: 0 }}>
              Trumpet — Joe Herndon, Joe Badaczewski, Alex Perez, Adam
              Bleil
            </p>

            <p style={{ margin: 0 }}>
              Trombone — Reggie Watkins, Emmett Goods, Jim Weltman,
              Taylor Fong
            </p>

            <p style={{ margin: 0 }}>
              Sax — Curtis Johnson, Yoko Suzuki, Kenny Powell, Rick Matt,
              Joe Scheller
            </p>

            <p style={{ margin: 0 }}>
              Drums — Dave Glover
            </p>

            <p style={{ margin: 0 }}>
              Piano — Michael Bernabe
            </p>

            <p style={{ margin: 0 }}>
              Bass — Ryan McMasters
            </p>

            <div style={{ height: 16 }} />

            <p
              style={{
                fontWeight: 600,
                marginBottom: 6,
              }}
            >
              Sassafrass — 2025 Pitt Jazz Ensemble Fall Concert
            </p>

            <p style={{ margin: 0 }}>
              Conductor — Ralph Guzzi
            </p>

            <p style={{ margin: 0 }}>
              Piano — Joe Pearson
            </p>

            <p style={{ margin: 0 }}>
              Trumpet — Naimi Weiss, Oliver Mazie, Chaya Thomas, Reese
              Pulkownik
            </p>

            <p style={{ margin: 0 }}>
              Trombone — Nick McFeeters, Maxine Van Nortwick, Brendan
              Long, Rory Feathers
            </p>

            <p style={{ margin: 0 }}>
              Sax — Anna Makoul, Dorothy Vogel, Michael Levin, Carson
              Hertick, Michael Evans
            </p>

            <p style={{ margin: 0 }}>
              Drums — Carlos Morrison
            </p>

            <p style={{ margin: 0 }}>
              Bass — Mayren Comenencia
            </p>

            <p style={{ margin: 0 }}>
              Guitar — Steve Porreca
            </p>

            <p style={{ margin: 0 }}>
              Vibraphone — Tim Bottegal
            </p>

            <div style={{ height: 20 }} />

            <p
              style={{
                fontStyle: "italic",
                opacity: 0.85,
              }}
            >
              * All unmentioned tracks performed by Joe Pearson
            </p>
          </div>
        </div>
      )}
    </>
  );
}
