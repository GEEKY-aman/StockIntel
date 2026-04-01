import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { TiltCard } from '../components/ui/3D/TiltCard';
import { Package, BrainCircuit, ScanLine, Users, FileText, Bot } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function Landing() {
  const { scrollYProgress } = useScroll();
  const y1 = useTransform(scrollYProgress, [0, 1], [0, -100]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, 100]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#080808] text-gray-900 dark:text-gray-50 overflow-hidden font-sans">
      
      {/* Landing Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white/70 dark:bg-[#080808]/70 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800/60">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-tr from-primary-600 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Package className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-primary-400">
              StockIntel
            </span>
          </div>
          <div className="flex gap-4">
            <Link to="/sign-in">
              {/* Removed hidden sm:inline-flex to fix login button not appearing */}
              <Button variant="ghost" className="inline-flex relative hover:bg-primary-50 dark:hover:bg-primary-500/10 hover:text-primary-600 dark:hover:text-primary-400">Sign In</Button>
            </Link>
            <Link to="/dashboard">
              <Button className="bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 border-none shadow-[0_4px_14px_0_rgba(99,102,241,0.39)]">Live Demo</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative pt-32 pb-20 sm:pt-40 sm:pb-24 overflow-hidden">
        {/* Abstract Background Gradients */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-500/20 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/10 blur-[100px] rounded-full pointer-events-none" />
        
        {/* Floating Ambient 3D Shapes */}
        <motion.div style={{ y: y1 }} className="absolute left-[10%] top-[40%] w-32 h-32 rounded-3xl bg-gradient-to-tr from-purple-500/20 to-pink-500/20 backdrop-blur-xl border border-white/10 blur-[2px] rotate-12 pointer-events-none" />
        <motion.div style={{ y: y2 }} className="absolute right-[15%] top-[20%] w-24 h-24 rounded-full bg-gradient-to-tr from-blue-500/20 to-cyan-500/20 backdrop-blur-xl border border-white/10 blur-[1px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 text-sm font-semibold mb-6 ring-1 ring-primary-500/20 shadow-sm">
               Next Gen 3D Interface Model
            </div>
            
            <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight mb-6">
              Inventory management, <br/>
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-indigo-500">
                now with a brain.
              </span>
            </h1>
            <p className="text-xl text-gray-500 dark:text-gray-400 mb-10 max-w-2xl mx-auto">
              Stop guessing your stock levels. StockIntel uses predictive AI to perfectly time your restocking, automate invoicing, and cut your carrying costs.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link to="/sign-up">
                <Button size="lg" className="text-md shadow-[0_8px_30px_rgb(99,102,241,0.3)] bg-primary-600 hover:bg-primary-500 border-none px-8 py-6 rounded-2xl">Get Started Free</Button>
              </Link>
              <Link to="/dashboard">
                <Button size="lg" variant="secondary" className="text-md backdrop-blur-md px-8 py-6 rounded-2xl border-gray-200 dark:border-gray-800 shadow-sm hover:shadow-md transition-shadow">Explore Dashboard</Button>
              </Link>
            </div>
          </motion.div>

          {/* Original 3D Dashboard Mockup preserved to fix "mess up all 3d icon in one" */}
          <motion.div 
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="mt-20 perspective-[2000px] relative"
          >
            {/* Ambient shadow for 3D depth */}
            <div className="absolute inset-0 top-10 bg-primary-500/10 blur-3xl transform scale-90" />
            
            <TiltCard className="max-w-4xl mx-auto rounded-2xl ring-1 ring-gray-200/50 dark:ring-gray-800/80 shadow-[0_20px_50px_rgba(0,0,0,0.15)] bg-white dark:bg-[#111] border-t border-white/20 backdrop-blur-xl relative z-10">
              <div className="w-full h-12 border-b border-gray-100 dark:border-gray-800/50 flex items-center px-4 gap-2 bg-gray-50 dark:bg-gray-900/50 rounded-t-2xl">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
              </div>
              <div className="p-4 sm:p-8 flex flex-col sm:flex-row gap-6">
                 {/* Fake sidebar */}
                 <div className="w-48 hidden sm:flex flex-col gap-2 opacity-60">
                    <div className="h-8 w-full bg-gradient-to-r from-gray-200 to-gray-100 dark:from-gray-800 dark:to-gray-800/60 rounded-lg mb-4" />
                    <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-800/70 rounded" />
                    <div className="h-4 w-5/6 bg-gray-200 dark:bg-gray-800/70 rounded" />
                    <div className="h-4 w-2/3 bg-gray-200 dark:bg-gray-800/70 rounded" />
                 </div>
                 {/* Fake content */}
                 <div className="flex-1 space-y-4">
                    <div className="flex gap-4">
                      <div className="h-28 flex-1 bg-gradient-to-br from-primary-50 to-white dark:from-primary-900/20 dark:to-transparent rounded-2xl border border-primary-100 dark:border-primary-900/50 p-5 shadow-sm">
                        <div className="h-4 w-1/2 bg-primary-200 dark:bg-primary-800/80 rounded mb-3" />
                        <div className="h-8 w-1/3 bg-primary-400 dark:bg-primary-600/80 rounded" />
                      </div>
                      <div className="h-28 flex-1 bg-gradient-to-br from-gray-50 to-white dark:from-gray-800/40 dark:to-transparent rounded-2xl border border-gray-100 dark:border-gray-800/50 p-5 shadow-sm">
                        <div className="h-4 w-1/2 bg-gray-200 dark:bg-gray-700/80 rounded mb-3" />
                        <div className="h-8 w-1/3 bg-gray-300 dark:bg-gray-600/60 rounded" />
                      </div>
                    </div>
                    <div className="h-48 w-full bg-gray-50 dark:bg-gray-800/30 rounded-2xl border border-gray-100 dark:border-gray-800/50 p-6 shadow-inner">
                       <div className="space-y-4 mt-4">
                         <div className="h-4 w-full bg-gradient-to-r from-gray-200 to-transparent dark:from-gray-700/60 dark:to-transparent rounded" />
                         <div className="h-4 w-[90%] bg-gradient-to-r from-gray-200 to-transparent dark:from-gray-700/60 dark:to-transparent rounded" />
                         <div className="h-4 w-3/4 bg-gradient-to-r from-gray-200 to-transparent dark:from-gray-700/60 dark:to-transparent rounded" />
                       </div>
                    </div>
                 </div>
              </div>
            </TiltCard>
          </motion.div>
        </div>

        {/* --- Social Proof --- */}
        <div className="border-y border-gray-200/50 dark:border-white/5 bg-white/50 dark:bg-white/[0.02] mt-20 sm:mt-32 backdrop-blur-sm relative z-20">
          <div className="max-w-7xl mx-auto px-6 py-10 sm:py-16 flex flex-col items-center">
            <p className="text-xs sm:text-sm font-semibold text-gray-400 uppercase tracking-widest mb-8 sm:mb-12">Powering modern inventory operations at</p>
            <div className="flex flex-wrap justify-center gap-10 sm:gap-20 opacity-50 grayscale hover:grayscale-0 transition-all duration-500 saturate-[0.8]">
               {/* Faux Company Logos using tailwind shapes for illustration */}
               <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white"><div className="w-8 h-8 rounded bg-gradient-to-tr from-gray-400 to-gray-200 dark:from-gray-700 dark:to-gray-500" /> Acme Corp</div>
               <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white"><div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-cyan-400" /> Beta Inc</div>
               <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white"><div className="w-8 h-8 rotate-45 border-4 border-emerald-500 rounded-sm" /> Gamma Logistics</div>
               <div className="flex items-center gap-2 font-bold text-xl text-gray-800 dark:text-white hidden sm:flex"><div className="w-8 h-8 bg-gradient-to-bl from-purple-500 to-fuchsia-500 rounded-lg skew-x-12" /> Delta Supplies</div>
            </div>
          </div>
        </div>
      </div>


      {/* Feature Bento Box with refined 3D-styled icons */}
      <div className="max-w-7xl mx-auto px-6 py-24 relative">
        <div className="absolute top-0 right-[20%] w-[30vw] h-[30vw] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="mb-16 text-center">
          <h2 className="text-4xl font-extrabold mb-4 tracking-tight">Unfair Advantages Included</h2>
          <p className="text-gray-500 text-lg max-w-2xl mx-auto">Not just a data table at all. It's an intelligent engine designed to eliminate manual data entry, automate negotiations, and save lost sales.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[300px]">
          {/* Feature 1 - Large */}
          <motion.div 
            whileHover={{ y: -8, scale: 1.01 }}
            className="md:col-span-2 rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-[#111] dark:to-[#0a0a0a] p-10 border border-gray-200/50 dark:border-gray-800 overflow-hidden relative group shadow-sm hover:shadow-2xl hover:shadow-primary-500/10 transition-all duration-300"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-primary-500/10 blur-[60px] rounded-full group-hover:bg-primary-500/20 transition-colors duration-500" />
            
            {/* Faux 3D Icon styling layer */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center shadow-[0_8px_16px_rgba(99,102,241,0.4)] mb-6 transform rotate-3 scale-110 group-hover:rotate-0 transition-transform duration-300 relative z-10">
               <BrainCircuit className="w-8 h-8 text-white drop-shadow-md" />
            </div>
            
            <h3 className="text-3xl font-extrabold mb-3 relative z-10">Predictive AI Restocking</h3>
            <p className="text-gray-500 dark:text-gray-400 text-lg max-w-md relative z-10">Our intelligence engine studies your sales velocity and tells you exactly what to buy, before you ever hit zero stock.</p>
            
            {/* Visual flair retaining 3D detail */}
            <div className="absolute -right-4 -bottom-4 w-96 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl rounded-tl-2xl border border-gray-200/50 dark:border-gray-800 shadow-[0_0_40px_rgba(0,0,0,0.1)] p-6 transition-transform group-hover:-translate-x-4 group-hover:-translate-y-4 duration-500 ease-out">
               <div className="flex items-center gap-3 mb-4">
                 <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                 <span className="text-sm font-bold text-red-500 uppercase tracking-wider">Critical Order Due By Friday</span>
               </div>
               <div className="h-3 w-full bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden mb-2 shadow-inner">
                 <div className="h-full w-[85%] bg-gradient-to-r from-green-400 via-yellow-400 to-red-400" />
               </div>
               <span className="text-xs font-semibold text-gray-500 tracking-wide">Stock depleting faster than usual (+45%)</span>
            </div>
          </motion.div>

          {/* Feature 2 - Small */}
          <motion.div 
            whileHover={{ y: -8 }}
            className="rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-[#111] dark:to-[#0a0a0a] p-8 border border-gray-200/50 dark:border-gray-800 overflow-hidden relative group shadow-sm hover:shadow-2xl transition-all duration-300"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center shadow-[0_8px_16px_rgba(168,85,247,0.4)] mb-6 transform -rotate-3 scale-110 group-hover:rotate-0 transition-transform duration-300">
              <ScanLine className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-3">Instant Scanning</h3>
            <p className="text-gray-500 dark:text-gray-400">Use your webcam or mobile device to instantly ring up products into invoices via barcode.</p>
          </motion.div>

           {/* Feature 3 - Small */}
           <motion.div 
            whileHover={{ y: -8 }}
            className="rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-[#111] dark:to-[#0a0a0a] p-8 border border-gray-200/50 dark:border-gray-800 overflow-hidden relative group shadow-sm hover:shadow-2xl transition-all duration-300"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-[0_8px_16px_rgba(59,130,246,0.4)] mb-6 transform rotate-3 scale-110 group-hover:rotate-0 transition-transform duration-300">
              <FileText className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold mb-2">Receipt OCR</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Upload a picture of a supplier invoice, and our AI instantly extracts the line items and stock counts.</p>
          </motion.div>
          
          {/* Feature 4 - Small */}
          <motion.div 
            whileHover={{ y: -8 }}
            className="rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-[#111] dark:to-[#0a0a0a] p-8 border border-gray-200/50 dark:border-gray-800 overflow-hidden relative group shadow-sm hover:shadow-2xl transition-all duration-300"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center shadow-[0_8px_16px_rgba(249,115,22,0.4)] mb-6 transform -rotate-3 scale-110 group-hover:rotate-0 transition-transform duration-300">
              <Users className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold mb-2">Customer Churn AI</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Identify clients who missed their regular reorder window and instantly auto-draft "We Miss You" discount offers.</p>
          </motion.div>

          {/* Feature 5 - Small */}
          <motion.div 
            whileHover={{ y: -8 }}
            className="rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-[#111] dark:to-[#0a0a0a] p-8 border border-gray-200/50 dark:border-gray-800 overflow-hidden relative group shadow-sm hover:shadow-2xl transition-all duration-300"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-[0_8px_16px_rgba(16,185,129,0.4)] mb-6 transform rotate-3 scale-110 group-hover:rotate-0 transition-transform duration-300">
              <Bot className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-xl font-bold mb-2">Supplier Bot</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Need to reorder stock? Have the generative AI auto-draft an email requesting volume discounts based on order history.</p>
          </motion.div>
        </div>

        <div className="py-16 sm:py-24">
             <div className="bg-gradient-to-br from-white to-gray-50 dark:from-white/5 dark:to-transparent border border-gray-200/50 dark:border-white/10 rounded-[2rem] p-8 sm:p-16 flex flex-col lg:flex-row items-center gap-12 shadow-2xl relative overflow-hidden backdrop-blur-lg group">
                <div className="absolute -left-32 -top-32 w-64 h-64 bg-primary-500/10 blur-[100px] rounded-full point-events-none group-hover:bg-primary-500/20 transition-all duration-700" />
                <div className="flex-1 relative z-10">
                   <div className="text-yellow-400 mb-6 flex gap-1">
                      {[1,2,3,4,5].map(i => <svg key={i} className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 17.27l4.15 2.51c.76.46 1.69-.22 1.49-1.08l-1.1-4.72 3.67-3.18c.67-.58.31-1.68-.57-1.75l-4.83-.41-1.89-4.46c-.34-.81-1.5-.81-1.84 0L9.19 8.63l-4.83.41c-.88.07-1.24 1.17-.57 1.75l3.67 3.18-1.1 4.72c-.2.86.73 1.54 1.49 1.08l4.15-2.5z"/></svg>)}
                   </div>
                   <h3 className="text-2xl sm:text-4xl font-semibold leading-tight mb-8 text-gray-900 dark:text-white">
                     "StockIntel's predictive engine caught a demand spike for our flagship product two weeks before it happened. It saved us from a $40k stockout scenario."
                   </h3>
                   <div className="flex items-center gap-4 mt-8">
                     <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-primary-600 to-indigo-500 p-[2px]">
                       <div className="w-full h-full rounded-full bg-gray-100 dark:bg-gray-900 border-2 border-white dark:border-[#111] flex items-center justify-center font-bold text-sm">SJ</div>
                     </div>
                     <div>
                       <p className="font-bold text-lg dark:text-white text-gray-900">Sarah Jenkins</p>
                       <p className="text-sm font-medium text-gray-500">Director of Operations, NextWave</p>
                     </div>
                   </div>
                </div>
                <div className="w-full lg:w-72 flex flex-col gap-6 relative z-10">
                   <div className="bg-white dark:bg-black/40 border border-gray-100 dark:border-white/5 p-6 rounded-2xl shadow-sm">
                     <p className="text-5xl font-black text-primary-500 mb-2">99<span className="text-3xl">%</span></p>
                     <p className="text-sm text-gray-500 dark:text-gray-400 font-medium tracking-wide">Accuracy in automated stock reordering recommendations.</p>
                   </div>
                   <div className="bg-white dark:bg-black/40 border border-gray-100 dark:border-white/5 p-6 rounded-2xl shadow-sm">
                     <p className="text-5xl font-black text-indigo-500 mb-2">12<span className="text-3xl">hrs</span></p>
                     <p className="text-sm text-gray-500 dark:text-gray-400 font-medium tracking-wide">Saved every single week on manual spreadsheet tracking.</p>
                   </div>
                </div>
             </div>
          </div>

           {/* Feature - Large CTA */}
           <motion.div 
            whileHover={{ y: -8, scale: 1.01 }}
            className="w-full rounded-[2rem] bg-gradient-to-r from-primary-600 to-indigo-600 p-12 lg:p-20 border border-primary-500 overflow-hidden flex flex-col justify-center items-center text-center text-white relative z-10 shadow-[0_20px_40px_rgba(99,102,241,0.2)] group"
          >
             <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.05] mix-blend-overlay" />
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-b from-transparent to-black/20" />
             
             <h2 className="text-4xl font-extrabold mb-4 relative z-10 drop-shadow-lg">Ready to upgrade your workflow?</h2>
             <p className="text-primary-100/90 mb-10 max-w-xl text-lg relative z-10">Join forward-thinking companies who rely on StockIntel's AI to eliminate manual data entry.</p>
             <Link to="/sign-up" className="relative z-10">
               <Button size="lg" className="bg-white text-black hover:bg-gray-100 shadow-[0_10px_20px_rgba(0,0,0,0.2)] hover:shadow-[0_15px_30px_rgba(0,0,0,0.3)] transition-all px-10 py-6 rounded-2xl font-bold text-lg transform group-hover:scale-105 duration-300">
                 Create Free Account
               </Button>
             </Link>
          </motion.div>
      </div>
      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-white/10 bg-white dark:bg-[#030303] pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-6">
           <div className="grid grid-cols-2 md:grid-cols-5 gap-y-12 gap-x-8 mb-16">
              <div className="col-span-2">
                 <div className="flex items-center gap-2 mb-6">
                   <div className="w-8 h-8 bg-gradient-to-tr from-primary-600 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg shadow-primary-500/30">
                     <Package className="w-5 h-5 text-white" />
                   </div>
                   <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-indigo-400">
                     StockIntel
                   </span>
                 </div>
                 <p className="text-gray-500 text-sm max-w-sm mb-6 leading-relaxed">
                   Building the intelligence layer for modern retail and continuous wholesale operations. Eliminate the guesswork from your supply chain.
                 </p>
              </div>
              
              <div>
                 <h4 className="font-semibold mb-6 text-gray-900 dark:text-white text-sm uppercase tracking-wider">Product</h4>
                 <ul className="space-y-3 text-sm font-medium text-gray-500 dark:text-gray-400">
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Features</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Integrations</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Pricing</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Changelog</a></li>
                 </ul>
              </div>
              
              <div>
                 <h4 className="font-semibold mb-6 text-gray-900 dark:text-white text-sm uppercase tracking-wider">Resources</h4>
                 <ul className="space-y-3 text-sm font-medium text-gray-500 dark:text-gray-400">
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Documentation</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">API Reference</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Community</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Blog</a></li>
                 </ul>
              </div>

              <div>
                 <h4 className="font-semibold mb-6 text-gray-900 dark:text-white text-sm uppercase tracking-wider">Company</h4>
                 <ul className="space-y-3 text-sm font-medium text-gray-500 dark:text-gray-400">
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">About Us</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Customers</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Careers</a></li>
                    <li><a href="#" className="hover:text-primary-600 dark:hover:text-primary-400 transition-colors">Contact</a></li>
                 </ul>
              </div>
           </div>
           
           <div className="pt-8 border-t border-gray-200 dark:border-white/10 flex flex-col md:flex-row items-center justify-between text-xs font-medium text-gray-400 dark:text-gray-500">
              <p>© {new Date().getFullYear()} StockIntel Inc. All rights reserved.</p>
              <div className="flex gap-6 mt-4 md:mt-0">
                 <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Privacy Policy</a>
                 <a href="#" className="hover:text-gray-900 dark:hover:text-white transition-colors">Terms of Service</a>
              </div>
           </div>
        </div>
      </footer>
    </div>
  );
}
