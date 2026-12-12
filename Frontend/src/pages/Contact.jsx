import { useState } from "react";
import { MdCall, MdEmail } from "react-icons/md";
import { contactAPI } from "../services/api";
import { useSettings } from "../context/SettingsContext";
import { toast } from "react-toastify";

function ContactPage() {
  const { settings } = useSettings();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSubmitting(true);
    try {
      const res = await contactAPI.sendMessage(formData);
      toast.success(res.data?.message || "Message sent successfully!");
      setFormData({ name: "", email: "", phone: "", message: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#fafafa] min-h-screen flex flex-col">
      {/* Breadcrumb */}
      <div className="max-w-6xl mx-auto w-full px-4 pt-8 pb-2 text-sm text-gray-500">
        Home / <span className="text-black font-medium">Contact</span>
      </div>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto w-full px-4 py-4 flex flex-col md:flex-row gap-8">
        {/* Left: Contact Info */}
        <div className="bg-white rounded-lg p-6 flex-1 max-w-md min-h-[320px] shadow-sm">
          {/* Call */}
          <div className="flex items-start gap-3 mt-3 mb-6">
            <div className="bg-red-100 rounded-full p-2">
              <MdCall size={24} className="text-red-500" />
            </div>
            <div>
              <div className="font-semibold mb-1">{settings?.contactCallTitle || "Call To Us"}</div>
              <div className="text-sm text-gray-600 mb-1">
                {settings?.contactCallSubtitle || "We are available 24/7, 7 days a week."}
              </div>
              <div className="text-sm font-medium text-gray-800">
                Phone: {settings?.storePhone || "+88015-88888-9999"}
              </div>
            </div>
          </div>
          <hr className="my-4" />
          {/* Write */}
          <div className="flex items-start gap-3">
            <div className="bg-red-100 rounded-full p-2">
              <MdEmail size={24} className="text-red-500" />
            </div>
            <div>
              <div className="font-semibold mb-1">{settings?.contactWriteTitle || "Write To Us"}</div>
              <div className="text-sm text-gray-600 mb-1">
                {settings?.contactWriteSubtitle || "Fill out our form and we will contact you within 24 hours."}
              </div>
              <div className="text-sm text-gray-800">
                Email: {settings?.storeEmail || "customer@exclusive.com"}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Contact Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg p-6 flex-[2] flex flex-col gap-4 min-h-[320px] shadow-sm"
        >
          <div className="flex flex-col mt-4 md:flex-row gap-4">
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Your Name *"
              className="border border-gray-300 rounded-md px-4 py-2 w-full focus:outline-none focus:border-red-500"
              required
            />
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Your Email *"
              className="border border-gray-300 rounded-md px-4 py-2 w-full focus:outline-none focus:border-red-500"
              required
            />
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Your Phone"
              className="border border-gray-300 rounded-md px-4 py-2 w-full focus:outline-none focus:border-red-500"
            />
          </div>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Your Message *"
            rows={5}
            className="border border-gray-300 rounded-md px-4 py-2 w-full focus:outline-none focus:border-red-500 resize-none"
            required
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="bg-red-500 text-white rounded-md px-8 py-2.5 font-semibold hover:bg-red-600 transition disabled:opacity-50"
            >
              {submitting ? "Sending..." : settings?.contactFormButtonText || "Send Message"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default ContactPage;
