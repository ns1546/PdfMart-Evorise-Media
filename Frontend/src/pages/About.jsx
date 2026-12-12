import { FaFacebookF, FaTwitter, FaInstagram, FaLinkedinIn } from "react-icons/fa";
import { MdLocalShipping, MdHeadsetMic, MdCheckCircle } from "react-icons/md";
import { useSettings } from "../context/SettingsContext";

export default function About() {
  const { settings } = useSettings();
  const stats = settings?.aboutStats?.length
    ? settings.aboutStats
    : [
        { label: "10.5k", desc: "Sellers active on our site" },
        { label: "33k", desc: "Monthly Product Sale" },
        { label: "45.5k", desc: "Customers active on site" },
        { label: "25k", desc: "Annual gross sale on our site" },
      ];
  const team = settings?.aboutTeam?.length
    ? settings.aboutTeam
    : [
        {
          name: "N. Stasin",
          role: "Founder & Chairman",
          img: "https://randomuser.me/api/portraits/men/32.jpg",
        },
        {
          name: "Emma Watson",
          role: "Managing Director",
          img: "https://randomuser.me/api/portraits/women/44.jpg",
        },
        {
          name: "Will Smith",
          role: "Product Designer",
          img: "https://randomuser.me/api/portraits/men/54.jpg",
        },
      ];

  return (
    <div className="bg-[#fafafa] min-h-screen flex flex-col">
      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto w-full px-4 pt-8 pb-2 text-sm text-gray-500">
        Home / <span className="text-black font-medium">About</span>
      </div>
      {/* Our Story Section */}
      <main className="max-w-6xl mx-auto w-full px-4 py-4">
        <div className="flex flex-col md:flex-row gap-8 items-center mb-10">
          <div className="flex-1">
            <h2 className="text-4xl sm:text-5xl font-bold mb-4">
              {settings?.aboutPageTitle || "Our Story"}
            </h2>
            <p className="text-gray-700 mt-6 mb-4 leading-relaxed">
              {settings?.aboutParagraph1}
            </p>
            <p className="text-gray-700 leading-relaxed mb-4">
              {settings?.aboutParagraph2}
            </p>
            {settings?.aboutHighlightBox && (
              <div className="p-4 bg-red-50 border-l-4 border-red-500 rounded text-sm text-red-900 font-medium">
                {settings.aboutHighlightBox}
              </div>
            )}
          </div>
          <div className="flex-1 flex justify-center">
            <img
              src={
                settings?.aboutImageUrl ||
                "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=400&q=80"
              }
              alt={settings?.aboutPageTitle || "Our Story"}
              className="rounded-lg w-full max-w-[340px] object-cover"
            />
          </div>
        </div>
        {/* Stats Boxes */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-10">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center rounded-lg border border-black py-8 bg-white text-center px-3"
            >
              <div className="text-2xl font-bold mb-2">{stat.label}</div>
              <div className="text-sm text-gray-700">{stat.desc}</div>
            </div>
          ))}
        </div>
        {/* Team Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {team.map((member, idx) => (
            <div
              key={idx}
              className="bg-transparent shadow-none flex flex-col items-center py-8 px-4"
            >
              <img
                src={member.img}
                alt={member.name}
                className="w-40 h-56 rounded-xl object-cover mb-4"
              />
              <div className="font-semibold text-2xl mb-1">{member.name}</div>
              <div className="text-gray-500 mb-3 text-lg">{member.role}</div>
              <div className="flex gap-4 text-gray-400 text-xl">
                <a href={settings?.socialFacebook || "#"} target="_blank" rel="noopener noreferrer" className="hover:text-red-500">
                  <FaFacebookF />
                </a>
                <a href={settings?.socialTwitter || "#"} target="_blank" rel="noopener noreferrer" className="hover:text-red-500">
                  <FaTwitter />
                </a>
                <a href={settings?.socialInstagram || "#"} target="_blank" rel="noopener noreferrer" className="hover:text-red-500">
                  <FaInstagram />
                </a>
                <a href={settings?.socialLinkedin || "#"} target="_blank" rel="noopener noreferrer" className="hover:text-red-500">
                  <FaLinkedinIn />
                </a>
              </div>
            </div>
          ))}
        </div>
        {/* Service Features */}
        <div className="flex flex-col items-center lg:flex-row lg:justify-center gap-10 mb-10">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-white p-3 mb-3 shadow-sm">
              <MdLocalShipping size={32} color="#222" />
            </div>
            <div className="font-bold text-lg mb-1">{settings?.service1Title || "FREE AND FAST DELIVERY"}</div>
            <div className="text-gray-500 text-sm">{settings?.service1Desc}</div>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-white p-3 mb-3 shadow-sm">
              <MdHeadsetMic size={32} color="#222" />
            </div>
            <div className="font-bold text-lg mb-1">{settings?.service2Title || "24/7 CUSTOMER SERVICE"}</div>
            <div className="text-gray-500 text-sm">{settings?.service2Desc}</div>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-white p-3 mb-3 shadow-sm">
              <MdCheckCircle size={32} color="#222" />
            </div>
            <div className="font-bold text-lg mb-1">{settings?.service3Title || "MONEY BACK GUARANTEE"}</div>
            <div className="text-gray-500 text-sm">{settings?.service3Desc}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
