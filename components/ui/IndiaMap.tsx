import React, { useState } from 'react';

interface TooltipData {
    x: number;
    y: number;
    name: string;
    label: string;
}

interface IndiaMapProps {
    data: Map<string, { value: number, label: string }>;
    colorScale: (value: number) => string;
}

const IndiaMap: React.FC<IndiaMapProps> = ({ data, colorScale }) => {
    const [tooltip, setTooltip] = useState<TooltipData | null>(null);

    const handleMouseEnter = (e: React.MouseEvent<SVGPathElement>, stateName: string) => {
        const stateData = data.get(stateName);
        if (stateData) {
            setTooltip({
                x: e.clientX,
                y: e.clientY,
                name: stateName,
                label: stateData.label
            });
        }
    };

    const handleMouseLeave = () => {
        setTooltip(null);
    };
    
    // Simplified SVG paths for major Indian states
    const statePaths: { [key: string]: string } = {
        'Jammu and Kashmir': "M223.5,6.5 L241.5,56.5 L211.5,51.5 L192.5,23.5 L223.5,6.5 Z",
        'Rajasthan': "M130.5,103.5 L199.5,152.5 L202.5,212.5 L129.5,193.5 L130.5,103.5 Z",
        'Gujarat': "M92.5,194.5 L133.5,214.5 L121.5,263.5 L81.5,248.5 L92.5,194.5 Z",
        'Maharashtra': "M135.5,218.5 L211.5,249.5 L200.5,310.5 L128.5,280.5 L135.5,218.5 Z",
        'Karnataka': "M163.5,314.5 L209.5,334.5 L194.5,389.5 L152.5,372.5 L163.5,314.5 Z",
        'Kerala': "M164.5,394.5 L180.5,417.5 L170.5,441.5 L156.5,422.5 L164.5,394.5 Z",
        'Tamil Nadu': "M183.5,391.5 L234.5,413.5 L219.5,461.5 L172.5,444.5 L183.5,391.5 Z",
        'Andhra Pradesh': "M191.5,313.5 L247.5,333.5 L231.5,406.5 L188.5,385.5 L191.5,313.5 Z",
        'Telangana': "M198.5,285.5 L242.5,291.5 L234.5,327.5 L194.5,310.5 L198.5,285.5 Z",
        'Odisha': "M266.5,251.5 L307.5,282.5 L288.5,328.5 L249.5,302.5 L266.5,251.5 Z",
        'West Bengal': "M328.5,194.5 L347.5,234.5 L320.5,274.5 L300.5,230.5 L328.5,194.5 Z",
        'Arunachal Pradesh': "M392.5,102.5 L431.5,123.5 L406.5,152.5 L372.5,126.5 L392.5,102.5 Z",
        'Assam': "M369.5,142.5 L420.5,163.5 L394.5,189.5 L351.5,167.5 L369.5,142.5 Z",
        'Bihar': "M289.5,159.5 L334.5,170.5 L320.5,207.5 L280.5,191.5 L289.5,159.5 Z",
        'Uttar Pradesh': "M210.5,147.5 L288.5,164.5 L273.5,229.5 L203.5,209.5 L210.5,147.5 Z",
        'Madhya Pradesh': "M182.5,191.5 L272.5,214.5 L252.5,282.5 L170.5,259.5 L182.5,191.5 Z",
        'Punjab': "M184.5,69.5 L215.5,80.5 L202.5,108.5 L175.5,95.5 L184.5,69.5 Z",
        'Delhi': "M205.5,125.5 L215.5,128.5 L212.5,135.5 L202.5,132.5 L205.5,125.5 Z",
    };

    return (
        <div className="relative w-full h-full">
            <svg viewBox="0 0 500 500" className="w-full h-auto">
                <g>
                    {Object.entries(statePaths).map(([stateName, path]) => (
                        <path
                            key={stateName}
                            d={path}
                            className={`stroke-white dark:stroke-gray-800 stroke-2 transition-all duration-200 cursor-pointer hover:opacity-80`}
                            fill={colorScale(data.get(stateName)?.value || 0)}
                            onMouseEnter={(e) => handleMouseEnter(e, stateName)}
                            onMouseLeave={handleMouseLeave}
                        />
                    ))}
                </g>
            </svg>
            {tooltip && (
                <div 
                    className="absolute bg-gray-900 text-white text-sm rounded-md px-3 py-1.5 pointer-events-none shadow-lg"
                    style={{ left: tooltip.x + 15, top: tooltip.y + 15 }}
                >
                    <p className="font-bold">{tooltip.name}</p>
                    <p>{tooltip.label}</p>
                </div>
            )}
        </div>
    );
};

export default IndiaMap;
