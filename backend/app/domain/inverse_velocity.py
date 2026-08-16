"""
Inverse-velocity time-to-failure estimation (Fukuzono 1985; Rose & Hungr 2007).

A slope entering tertiary creep accelerates such that its displacement rate
v(t) diverges at a finite failure time t_f. For the common case (Fukuzono's
alpha = 2), 1/v(t) falls almost linearly to zero as t -> t_f. Fitting a
straight line through a trailing window of observed 1/v and finding where it
crosses zero gives a predicted failure time -- and the regression's own
uncertainty gives a defensible confidence band around it, instead of a single
confident timestamp.

This module is the one place that produces `ttf_window_min` / `confidence` --
both the scenario generator and (eventually) any live-inference path should
call through here rather than hand-authoring numbers.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass
class InverseVelocityFit:
    slope: float
    intercept: float
    r2: float
    n: int
    predicted_failure_t: float | None  # None if the fit doesn't converge (slope >= 0)
    se_failure_t: float | None  # standard error of predicted_failure_t, via the delta method


def fit_inverse_velocity(t: np.ndarray, inv_v: np.ndarray) -> InverseVelocityFit:
    """
    Ordinary-least-squares fit of inv_v ~ a + b*t over a trailing window,
    plus the standard error of the line's x-intercept (predicted failure
    time), propagated from the OLS coefficient covariance via the delta
    method (tf = -a/b is a nonlinear function of the fitted coefficients).
    """
    n = len(t)
    if n < 3:
        return InverseVelocityFit(0.0, float(inv_v[-1]) if n else 0.0, 0.0, n, None, None)

    x_bar = float(np.mean(t))
    y_bar = float(np.mean(inv_v))
    sxx = float(np.sum((t - x_bar) ** 2))
    if sxx <= 0:
        return InverseVelocityFit(0.0, y_bar, 0.0, n, None, None)

    slope = float(np.sum((t - x_bar) * (inv_v - y_bar)) / sxx)
    intercept = y_bar - slope * x_bar

    fitted = intercept + slope * t
    resid = inv_v - fitted
    ss_res = float(np.sum(resid**2))
    ss_tot = float(np.sum((inv_v - y_bar) ** 2))
    r2 = 1.0 - ss_res / ss_tot if ss_tot > 0 else 0.0

    dof = max(n - 2, 1)
    sigma2 = ss_res / dof

    # OLS coefficient covariance for y = a + b*x:
    var_b = sigma2 / sxx
    var_a = sigma2 * (1.0 / n + x_bar**2 / sxx)
    cov_ab = -sigma2 * x_bar / sxx

    # Require the downward slope to be statistically meaningful (not just
    # noise around zero) before trusting its zero-crossing as a failure-time
    # estimate -- otherwise flat/background-creep windows would occasionally
    # produce a spurious prediction thousands of days out.
    se_slope = float(np.sqrt(max(var_b, 0.0)))
    t_stat_threshold = 2.0
    if slope >= 0 or (se_slope > 0 and abs(slope) < t_stat_threshold * se_slope):
        return InverseVelocityFit(slope, intercept, r2, n, None, None)

    predicted_failure_t = -intercept / slope

    # tf = -a/b  =>  d(tf)/da = -1/b,  d(tf)/db = a/b^2
    d_tf_da = -1.0 / slope
    d_tf_db = intercept / (slope**2)
    var_tf = (d_tf_da**2) * var_a + (d_tf_db**2) * var_b + 2 * d_tf_da * d_tf_db * cov_ab
    se_tf = float(np.sqrt(max(var_tf, 0.0)))

    return InverseVelocityFit(slope, intercept, r2, n, predicted_failure_t, se_tf)


def trailing_window(t: np.ndarray, inv_v: np.ndarray, current_index: int, window_days: float) -> tuple[np.ndarray, np.ndarray]:
    """Slice the trailing `window_days` of history ending at `current_index` (inclusive)."""
    t_now = t[current_index]
    lo = np.searchsorted(t, t_now - window_days, side="left")
    return t[lo : current_index + 1], inv_v[lo : current_index + 1]


def ttf_window_minutes(fit: InverseVelocityFit, t_now: float, z: float = 1.3) -> tuple[float, float] | None:
    """
    Convert a fit's predicted failure time (+/- z standard errors) into a
    [low, high] minutes-from-now window. z=1.3 is roughly an 80% interval
    for a normal approximation -- wide enough to be honest about the
    uncertainty, narrow enough to be useful on a status screen.
    """
    if fit.predicted_failure_t is None or fit.se_failure_t is None:
        return None
    center_days = fit.predicted_failure_t - t_now
    half_width_days = z * fit.se_failure_t
    low = max(0.0, (center_days - half_width_days) * 24 * 60)
    high = max(low, (center_days + half_width_days) * 24 * 60)
    return low, high


def confidence_from_fit(fit: InverseVelocityFit) -> float:
    """
    A defensible, data-derived confidence score (not hand-authored): scales
    with how well the trailing window actually fits a line (R^2). Floored/
    capped so it reads sensibly on screen.
    """
    if fit.predicted_failure_t is None:
        return 0.0
    return float(np.clip(0.5 + 0.45 * max(fit.r2, 0.0), 0.3, 0.97))


def classify_tier(ttf_center_min: float | None, in_acceleration: bool) -> str:
    """
    Maps a predicted time-to-failure (minutes) to the three-plus-safe tier
    scheme. Purely a function of the model's own output, not a time-gated
    lookup, so tier transitions are reproducible from the data alone.
    """
    if not in_acceleration or ttf_center_min is None:
        return "SAFE"
    if ttf_center_min > 180:
        return "WATCH"
    if ttf_center_min > 45:
        return "WARN"
    return "EVACUATE"
