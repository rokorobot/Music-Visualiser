
import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import type { VisualizationType } from '../types';

interface VisualizerProps {
  analyserNode: AnalyserNode;
  type: VisualizationType;
  sensitivity: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

let particleId = 0;

export const Visualizer: React.FC<VisualizerProps> = ({ analyserNode, type, sensitivity }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const animationFrameId = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);
  const rotationRef = useRef({ bass: 0, mids: 0, treble: 0 });

  // Clear SVG and reset states when visualization type changes
  useEffect(() => {
    if (svgRef.current) {
        const svg = d3.select(svgRef.current);
        svg.selectAll('*').remove();
    }
    particlesRef.current = [];
  }, [type]);


  const drawBars = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number) => {
    svg.selectAll('*').remove();
    const bufferLength = analyserNode.frequencyBinCount;
    const barWidth = (width / bufferLength) * 1.5;

    svg.selectAll('rect')
      .data(dataArray)
      .join('rect')
      .attr('x', (d, i) => i * (barWidth + 1))
      .attr('width', barWidth)
      .attr('y', d => height - Math.min(height, (d / 255) * height * sensitivity))
      .attr('height', d => Math.min(height, (d / 255) * height * sensitivity))
      .attr('fill', d => `hsl(${d / 255 * 360 + 180}, 80%, 60%)`);
  };

  const drawCircular = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number) => {
    svg.selectAll('*').remove();
    const bufferLength = analyserNode.frequencyBinCount;
    const centerX = width / 2;
    const centerY = height / 2;
    const maxRadius = Math.min(width, height) / 2.5;

    const angle = d3.scaleLinear()
        .domain([0, bufferLength])
        .range([0, 2 * Math.PI]);

    const radius = d3.scaleLinear()
        .domain([0, 255])
        .range([0, maxRadius]);
    
    const lowFreqAvg = d3.mean(dataArray.slice(0, bufferLength / 4)) || 0;
    const midFreqAvg = d3.mean(dataArray.slice(bufferLength / 4, bufferLength / 2)) || 0;

    // Center circle for bass
    svg.selectAll('circle.center-pulse')
      .data([lowFreqAvg])
      .join('circle')
      .attr('class', 'center-pulse')
      .attr('cx', centerX)
      .attr('cy', centerY)
      .attr('r', d => radius(d) * 0.5 * sensitivity)
      .attr('fill', 'none')
      .attr('stroke', `hsl(${lowFreqAvg / 255 * 360}, 80%, 60%)`)
      .attr('stroke-width', 2);


    const lineGenerator = d3.lineRadial<number>()
        .angle((d, i) => angle(i))
        .radius(d => maxRadius * 0.5 + Math.min(maxRadius * 0.5, (d / 255) * maxRadius * 0.5 * sensitivity))
        .curve(d3.curveCatmullRomClosed);

    svg.selectAll('path.waveform')
        .data([Array.from(dataArray)])
        .join('path')
        .attr('class', 'waveform')
        .attr('transform', `translate(${centerX}, ${centerY})`)
        .attr('d', lineGenerator)
        .attr('fill', 'none')
        .attr('stroke', `hsl(${midFreqAvg / 255 * 360 + 120}, 80%, 60%)`)
        .attr('stroke-width', 2);
  };
  
  const drawParticles = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number) => {
    const bufferLength = analyserNode.frequencyBinCount;
    const particles = particlesRef.current;

    // Bass (lower 8% of frequencies)
    const bassAvg = (d3.mean(dataArray.slice(0, Math.floor(bufferLength * 0.08))) || 0) / 255;
    // Mids (next 32%)
    const midAvg = (d3.mean(dataArray.slice(Math.floor(bufferLength * 0.08), Math.floor(bufferLength * 0.4))) || 0) / 255;
    // Treble (the rest)
    const trebleAvg = (d3.mean(dataArray.slice(Math.floor(bufferLength * 0.4))) || 0) / 255;

    // Create new particles based on frequencies
    if (bassAvg > 0.6) {
        for (let i = 0; i < 2; i++) {
            const angle = Math.random() * 2 * Math.PI;
            particles.push({
                id: particleId++,
                x: width / 2,
                y: height / 2,
                vx: Math.cos(angle) * (1 + Math.random() * 2),
                vy: Math.sin(angle) * (1 + Math.random() * 2),
                radius: 10 + bassAvg * 15 * sensitivity,
                color: `hsl(${240 + Math.random() * 60}, 90%, 70%)`,
                life: 60,
                maxLife: 60,
            });
        }
    }
     if (midAvg > 0.5) {
        particles.push({
            id: particleId++,
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2,
            radius: 4 + midAvg * 6,
            color: `hsl(${150 + Math.random() * 60}, 80%, 60%)`,
            life: 80,
            maxLife: 80,
        });
    }
    if (trebleAvg > 0.4) {
        for (let i = 0; i < 1; i++) {
            particles.push({
                id: particleId++,
                x: Math.random() * width,
                y: Math.random() > 0.5 ? 0 : height,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 4),
                radius: 2 + trebleAvg * 3,
                color: `hsl(${40 + Math.random() * 40}, 100%, 75%)`,
                life: 100,
                maxLife: 100,
            });
        }
    }
    
    // Bass kick effect
    if (bassAvg > 0.7) {
        particles.forEach(p => {
            const dx = p.x - width / 2;
            const dy = p.y - height / 2;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist > 1) {
                p.vx += (dx / dist) * bassAvg * 1.5 * sensitivity;
                p.vy += (dy / dist) * bassAvg * 1.5 * sensitivity;
            }
        });
    }

    // Update and filter particles
    particlesRef.current = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97; // friction
        p.vy *= 0.97;
        p.life -= 1;
        return p.life > 0 && p.x > -p.radius && p.x < width + p.radius && p.y > -p.radius && p.y < height + p.radius;
    });

    // Render particles
    svg.selectAll('circle')
        .data(particlesRef.current, p => p.id)
        .join(
            enter => enter.append('circle')
                .attr('cx', p => p.x)
                .attr('cy', p => p.y)
                .attr('r', p => p.radius)
                .attr('fill', p => p.color)
                .style('opacity', p => p.life / p.maxLife),
            update => update
                .attr('cx', p => p.x)
                .attr('cy', p => p.y)
                .attr('r', p => p.radius)
                .style('opacity', p => p.life / p.maxLife)
        );
  };
  
  const drawWave = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number, time: number) => {
    const bufferLength = analyserNode.frequencyBinCount;
    
    const bass = d3.mean(dataArray.slice(0, Math.floor(bufferLength * 0.1))) || 0;
    const mids = d3.mean(dataArray.slice(Math.floor(bufferLength * 0.1), Math.floor(bufferLength * 0.4))) || 0;
    const treble = d3.mean(dataArray.slice(Math.floor(bufferLength * 0.4))) || 0;

    const baseWaveData = [
        { id: 'bass-wave', value: bass, color: `hsl(240, 90%, 70%)`, frequency: 2, speed: 1.5, phase: 0, amplitudeMultiplier: 1.2 },
        { id: 'mids-wave', value: mids, color: `hsl(180, 80%, 65%)`, frequency: 4, speed: 2.5, phase: 1.5, amplitudeMultiplier: 1.0 },
        { id: 'treble-wave', value: treble, color: `hsl(50, 100%, 75%)`, frequency: 7, speed: 3.5, phase: 3.0, amplitudeMultiplier: 0.8 }
    ];

    const numShadows = 5;
    const shadowOffsetY = 3.0;
    const allPathsData = [];

    for (const baseWave of baseWaveData) {
        // 1. Highlight
        allPathsData.push({
            ...baseWave,
            id: `${baseWave.id}-highlight`,
            type: 'highlight',
            yOffset: -1.5,
        });

        // 2. Main Wave
        allPathsData.push({
            ...baseWave,
            id: `${baseWave.id}-main`,
            type: 'main',
            yOffset: 0,
        });

        // 3. Shadows
        for (let i = 0; i < numShadows; i++) {
            allPathsData.push({
                ...baseWave,
                id: `${baseWave.id}-shadow-${i}`,
                type: 'shadow',
                shadowIndex: i, // To calculate offset and color
                yOffset: (i + 1) * shadowOffsetY,
            });
        }
    }


    const lineGenerator = d3.line<[number, number]>()
        .x(d => d[0])
        .y(d => d[1])
        .curve(d3.curveBasis);

    svg.selectAll('path.wave')
        .data(allPathsData, item => item.id)
        .join('path')
        .attr('class', 'wave')
        .attr('fill', 'none')
        .style('mix-blend-mode', 'screen')
        .transition()
        .duration(50)
        .ease(d3.easeLinear)
        .attr('stroke', item => {
            const hsl = d3.hsl(item.color);
            if (item.type === 'highlight') {
                hsl.l = 0.95; // very bright
                hsl.s = 0.8;
            } else if (item.type === 'shadow') {
                hsl.l -= (item.shadowIndex + 1) * 0.08;
            }
            return hsl.toString();
        })
        .style('opacity', item => {
            if (item.type === 'highlight') {
                return 0.8;
            }
            if (item.type === 'shadow') {
                return 0.8 - (item.shadowIndex / numShadows) * 0.7;
            }
            return 1; // main wave
        })
        .attr('stroke-width', item => {
            const baseWidth = 2 + (item.value / 255) * 8;
            if (item.type === 'highlight') {
                return baseWidth * 0.3;
            }
            if (item.type === 'shadow') {
                return baseWidth * (1 - (item.shadowIndex / numShadows) * 0.4);
            }
            return baseWidth; // main wave
        })
        .attr('d', item => {
            const points: [number, number][] = [];
            const amplitude = (item.value / 255) * (height / 4.5) * item.amplitudeMultiplier * sensitivity;
            const waveYOffset = height / 2;
            const angularFrequency = (2 * Math.PI * item.frequency) / width;
            
            for (let x = 0; x <= width; x += 5) {
                const y = waveYOffset + item.yOffset + Math.sin(x * angularFrequency + time * 0.001 * item.speed + item.phase) * amplitude;
                points.push([x, y]);
            }
            return lineGenerator(points);
        });
  };

  const drawLine = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number) => {
    const bufferLength = analyserNode.frequencyBinCount;
    const data = Array.from(dataArray);

    // --- Define Generators ---
    const lineGenerator = d3.line<number>()
        .x((d, i) => (i / (bufferLength - 1)) * width)
        .y(d => height - Math.min(height, (d / 255) * height * sensitivity))
        .curve(d3.curveBasis);
    
    const areaGenerator = d3.area<number>()
        .x((d, i) => (i / (bufferLength - 1)) * width)
        .y0(height)
        .y1(d => height - Math.min(height, (d / 255) * height * sensitivity))
        .curve(d3.curveBasis);

    const linePathData = lineGenerator(data);
    const areaPathData = areaGenerator(data);
    if (!linePathData || !areaPathData) return;

    // --- Define Gradients ---
    const defs = svg.selectAll('defs').data([null]).join('defs');
    
    // Gradient for the stroke
    const lineGradientId = 'line-gradient';
    const lineGradient = defs.selectAll(`#${lineGradientId}`).data([null]).join('linearGradient')
        .attr('id', lineGradientId)
        .attr('x1', '0%').attr('y1', '100%')
        .attr('x2', '0%').attr('y2', '0%');
        
    lineGradient.selectAll('stop').data([
        { offset: '0%', color: '#6366f1' },   // Indigo
        { offset: '50%', color: '#a855f7' },  // Purple
        { offset: '100%', color: '#ec4899' }  // Pink
    ]).join('stop')
      .attr('offset', d => d.offset)
      .attr('stop-color', d => d.color);

    // Gradient for the fill area
    const areaGradientId = 'area-gradient';
    const areaGradient = defs.selectAll(`#${areaGradientId}`).data([null]).join('linearGradient')
        .attr('id', areaGradientId)
        .attr('x1', '0%').attr('y1', '100%')
        .attr('x2', '0%').attr('y2', '0%');

    areaGradient.selectAll('stop').data([
        { offset: '0%', color: '#a855f7', opacity: 0.0 }, // Purple transparent at bottom
        { offset: '100%', color: '#6366f1', opacity: 0.4 } // Indigo semi-transparent at top
    ]).join('stop')
        .attr('offset', d => d.offset)
        .attr('stop-color', d => d.color)
        .attr('stop-opacity', d => d.opacity);

    // --- Draw Area (before the line) ---
    svg.selectAll('path.area-graph')
        .data([areaPathData])
        .join('path')
        .attr('class', 'area-graph')
        .attr('fill', `url(#${areaGradientId})`)
        .transition()
        .duration(50)
        .ease(d3.easeLinear)
        .attr('d', d => d);

    // --- Draw Line ---
    svg.selectAll('path.line-graph')
        .data([linePathData])
        .join('path')
        .attr('class', 'line-graph')
        .attr('fill', 'none')
        .attr('stroke', `url(#${lineGradientId})`)
        .attr('stroke-width', 3)
        .attr('stroke-linejoin', 'round')
        .attr('stroke-linecap', 'round')
        .transition()
        .duration(50)
        .ease(d3.easeLinear)
        .attr('d', d => d);
  };

  const drawGeometric = (svg: d3.Selection<SVGSVGElement, unknown, null, undefined>, dataArray: Uint8Array, width: number, height: number) => {
    const bufferLength = analyserNode.frequencyBinCount;
    const centerX = width / 2;
    const centerY = height / 2;
    const minDim = Math.min(width, height);

    const bass = d3.mean(dataArray.slice(0, Math.floor(bufferLength * 0.1))) / 255 || 0;
    const mids = d3.mean(dataArray.slice(Math.floor(bufferLength * 0.1), Math.floor(bufferLength * 0.4))) / 255 || 0;
    const treble = d3.mean(dataArray.slice(Math.floor(bufferLength * 0.4))) / 255 || 0;

    rotationRef.current.bass += 0.1 + bass * 0.2;
    rotationRef.current.mids -= 0.15 + mids * 0.3;
    rotationRef.current.treble += 0.2 + treble * 0.4;

    const shapesData = [
      { id: 'bass-shape', type: 'square', value: bass, color: '#6366f1', rotation: rotationRef.current.bass, baseSize: minDim * 0.35 },
      { id: 'mids-shape', type: 'hexagon', value: mids, color: '#a855f7', rotation: rotationRef.current.mids, baseSize: minDim * 0.25 },
      { id: 'treble-shape', type: 'star', value: treble, color: '#ec4899', rotation: rotationRef.current.treble, baseSize: minDim * 0.1 }
    ];

    const getPolygonPoints = (sides: number, size: number) => {
        const points = [];
        const angleOffset = sides === 4 ? Math.PI / 4 : (sides % 2 === 0 ? Math.PI / sides : -Math.PI / 2);
        for (let i = 0; i < sides; i++) {
            const angle = (i / sides) * 2 * Math.PI + angleOffset;
            points.push([
                Math.cos(angle) * size,
                Math.sin(angle) * size
            ]);
        }
        return points.join(' ');
    };

    const getStarPoints = (points: number, outerSize: number, innerSize: number) => {
        const angle = Math.PI / points;
        let starPoints = "";
        for (let i = 0; i < 2 * points; i++) {
            const size = (i % 2 === 0) ? outerSize : innerSize;
            const x = Math.cos(i * angle - Math.PI / 2) * size;
            const y = Math.sin(i * angle - Math.PI / 2) * size;
            starPoints += `${x},${y} `;
        }
        return starPoints.trim();
    };

    const shapes = svg.selectAll('g.shape-group')
        .data(shapesData, d => d.id)
        .join('g')
        .attr('class', 'shape-group')
        .attr('transform', `translate(${centerX}, ${centerY})`);

    shapes.selectAll('polygon')
        .data(d => [d])
        .join(
            enter => enter.append('polygon')
                .attr('fill', 'none')
                .attr('points', d => {
                    const size = d.baseSize;
                    if (d.type === 'square') return getPolygonPoints(4, size);
                    if (d.type === 'hexagon') return getPolygonPoints(6, size);
                    if (d.type === 'star') return getStarPoints(5, size, size * 0.5);
                    return '';
                }),
            update => update,
            exit => exit.remove()
        )
        .transition()
        .duration(50)
        .ease(d3.easeLinear)
        .attr('stroke', d => {
            const hsl = d3.hsl(d.color);
            hsl.l = 0.6 + d.value * 0.3;
            return hsl.toString();
        })
        .attr('stroke-width', d => 2 + d.value * 5 * sensitivity)
        .attr('stroke-dasharray', d => d.type === 'star' && d.value > 0.7 ? '4 4' : 'none')
        .attr('transform', d => `rotate(${d.rotation})`)
        .attrTween('points', function(d) {
            const currentPoints = d3.select(this).attr('points');
            const size = d.baseSize + d.value * (minDim * 0.15) * sensitivity;
            let targetPoints;

            if (d.type === 'square') {
                targetPoints = getPolygonPoints(4, size);
            } else if (d.type === 'hexagon') {
                targetPoints = getPolygonPoints(6, size);
            } else if (d.type === 'star') {
                const outerRadius = size;
                const innerRadius = size * 0.5;
                targetPoints = getStarPoints(5, outerRadius, innerRadius);
            } else {
                targetPoints = '';
            }
            return d3.interpolateString(currentPoints, targetPoints);
        });
  };


  useEffect(() => {
    const svg = d3.select(svgRef.current);
    const dataArray = new Uint8Array(analyserNode.frequencyBinCount);

    const renderFrame = (time: number) => {
      if (!svgRef.current) return;
      const { width, height } = svgRef.current.getBoundingClientRect();
      
      analyserNode.getByteFrequencyData(dataArray);
      
      if (type === 'bars') {
        drawBars(svg, dataArray, width, height);
      } else if (type === 'circular') {
        drawCircular(svg, dataArray, width, height);
      } else if (type === 'particles') {
        drawParticles(svg, dataArray, width, height);
      } else if (type === 'wave') {
        drawWave(svg, dataArray, width, height, time);
      } else if (type === 'line') {
        drawLine(svg, dataArray, width, height);
      } else if (type === 'geometric') {
        drawGeometric(svg, dataArray, width, height);
      }
      
      animationFrameId.current = requestAnimationFrame(renderFrame);
    };

    animationFrameId.current = requestAnimationFrame(renderFrame);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [analyserNode, type, sensitivity]);

  return <svg ref={svgRef} width="100%" height="100%" />;
};
