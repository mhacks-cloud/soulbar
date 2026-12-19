//! Geometria pura da janela (sem dependência do Tauri) — testável.

use serde::Serialize;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct Rect {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
}

impl Rect {
    pub fn new(x: i32, y: i32, width: u32, height: u32) -> Self {
        Self { x, y, width, height }
    }
    pub fn right(&self) -> i32 {
        self.x + self.width as i32
    }
    pub fn bottom(&self) -> i32 {
        self.y + self.height as i32
    }
    pub fn contains_point(&self, px: i32, py: i32) -> bool {
        px >= self.x && py >= self.y && px < self.right() && py < self.bottom()
    }
}

#[derive(Debug, Clone, Copy, Serialize, PartialEq, Eq)]
pub struct Placement {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    pub monitor: usize,
}

/// Converte um tamanho lógico (CSS px) em físico para um fator de escala DPI.
pub fn physical_size(logical_w: f64, logical_h: f64, scale_factor: f64) -> (u32, u32) {
    let sf = if scale_factor.is_finite() && scale_factor > 0.0 { scale_factor } else { 1.0 };
    (
        (logical_w * sf).round().max(1.0) as u32,
        (logical_h * sf).round().max(1.0) as u32,
    )
}

/// Posiciona a janela dentro da área de trabalho.
///
/// A âncora é sempre o canto inferior direito (onde fica o chão do jogo),
/// assim alterar a escala ou abrir menus nunca desloca o chão.
/// `saved` é a âncora salva (direita, base) em pixels físicos.
pub fn place(work: Rect, size: (u32, u32), saved: Option<(i32, i32)>, monitor: usize) -> Placement {
    let (w, h) = size;
    let (mut right, mut bottom) = match saved {
        Some((r, b)) if work.contains_point(r - 1, b - 1) => (r, b),
        _ => (work.right(), work.bottom()),
    };
    // Mantém a janela inteira dentro da área de trabalho horizontalmente e
    // o chão (base) sempre acima da barra de tarefas.
    right = right.min(work.right()).max(work.x + w as i32);
    bottom = bottom.min(work.bottom()).max(work.y + h.min(work.height) as i32);
    Placement { x: right - w as i32, y: bottom - h as i32, width: w, height: h, monitor }
}

#[cfg(test)]
mod tests {
    use super::*;

    const WORK: Rect = Rect { x: 0, y: 0, width: 1920, height: 1040 }; // barra de 40px

    #[test]
    fn default_is_bottom_right_above_taskbar() {
        let p = place(WORK, (570, 450), None, 0);
        assert_eq!((p.x + p.width as i32, p.y + p.height as i32), (1920, 1040));
    }

    #[test]
    fn saved_anchor_is_respected_when_inside() {
        let p = place(WORK, (570, 450), Some((1200, 900)), 0);
        assert_eq!((p.x, p.y), (630, 450));
    }

    #[test]
    fn saved_anchor_outside_falls_back_to_corner() {
        let p = place(WORK, (570, 450), Some((5000, 900)), 0);
        assert_eq!((p.x + p.width as i32, p.y + p.height as i32), (1920, 1040));
    }

    #[test]
    fn never_below_taskbar_nor_offscreen_left() {
        let p = place(WORK, (570, 450), Some((100, 1040)), 0);
        assert!(p.x >= 0);
        assert!(p.y + p.height as i32 <= 1040);
    }

    #[test]
    fn secondary_monitor_with_negative_origin() {
        let work = Rect::new(-1280, 0, 1280, 984);
        let p = place(work, (855, 675), None, 1);
        assert_eq!(p.x + p.width as i32, 0);
        assert_eq!(p.y + p.height as i32, 984);
    }

    #[test]
    fn physical_size_respects_dpi() {
        assert_eq!(physical_size(570.0, 450.0, 1.5), (855, 675));
        assert_eq!(physical_size(570.0, 450.0, 1.25), (713, 563));
        assert_eq!(physical_size(570.0, 450.0, f64::NAN), (570, 450));
    }
}
