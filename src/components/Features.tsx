import { ShieldCheck, CheckCircle, Info } from 'lucide-react';
import { motion } from 'motion/react';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'خامات معتمدة',
    description: 'نستخدم أفضل القطاعات التركية والأوروبية الحاصلة على شهادات الجودة العالمية لضمان أطول عمر افتراضي للشبابيك والأبواب.'
  },
  {
    icon: CheckCircle,
    title: 'عزل حراري وصوتي',
    description: 'تقنيات عزل مزدوجة متطورة للصوت والحرارة والأتربة، مما يوفر لك بيئة داخلية هادئة ومثالية لمنزلك.'
  },
  {
    icon: Info,
    title: 'تنفيذ احترافي',
    description: 'فريق مهندسين وفنيين متخصصين لرفع المقاسات والتركيب بدقة تناهز الصفر خطأ، مع التزام تام بالجدول الزمني.'
  }
];

export default function Features() {
  return (
    <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 print:mt-10">
      {FEATURES.map((feature, index) => (
        <motion.div 
          key={index}
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: index * 0.1 }}
          className="bg-white p-6 rounded-2xl border-2 border-slate-200/90 shadow-sm hover:border-[#D6AD55] transition-all duration-300 flex flex-col items-center text-center group"
        >
          <div className="w-12 h-12 rounded-full glass-icon-light flex items-center justify-center text-[#B88A35] mb-4 group-hover:bg-[#171717] group-hover:text-[#D6AD55] group-hover:border-[#D6AD55] transition-colors duration-200">
            <feature.icon size={22} />
          </div>
          <h3 className="font-display font-black text-lg mb-2 text-[#171717]">{feature.title}</h3>
          <p className="text-slate-500 leading-relaxed text-sm">{feature.description}</p>
        </motion.div>
      ))}
    </div>
  );
}
