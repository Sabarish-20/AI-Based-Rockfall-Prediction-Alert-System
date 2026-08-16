import numpy as np
import pytest

from app.domain.inverse_velocity import (
    classify_tier,
    confidence_from_fit,
    fit_inverse_velocity,
    ttf_window_minutes,
)


def test_ttf_window_minutes_brackets_the_true_failure_time():
    tf_true = 25.0
    t = np.linspace(24.0, 24.9, 30)
    perturbation = 0.03 * np.sin(np.arange(30) * 1.9)
    fit = fit_inverse_velocity(t, (tf_true - t) + perturbation)

    lo, hi = ttf_window_minutes(fit, t_now=t[-1])
    true_minutes = (tf_true - t[-1]) * 24 * 60

    assert lo <= true_minutes <= hi
    assert lo >= 0


def test_perfectly_linear_series_recovers_known_failure_time():
    tf_true = 25.0
    t = np.linspace(20.0, 24.9, 40)
    inv_v = tf_true - t  # exactly linear, crosses zero at t=25.0

    fit = fit_inverse_velocity(t, inv_v)

    assert fit.predicted_failure_t == pytest.approx(tf_true, abs=1e-6)
    assert fit.se_failure_t == pytest.approx(0.0, abs=1e-6)
    assert fit.r2 == pytest.approx(1.0, abs=1e-6)


def test_noisy_linear_series_stays_close_with_nonzero_uncertainty():
    rng = np.random.default_rng(42)
    tf_true = 25.0
    t = np.linspace(20.0, 24.9, 60)
    inv_v = (tf_true - t) + rng.normal(0, 0.05, size=t.shape)

    fit = fit_inverse_velocity(t, inv_v)

    assert fit.predicted_failure_t == pytest.approx(tf_true, abs=0.3)
    assert fit.se_failure_t is not None and fit.se_failure_t > 0
    assert 0.8 < fit.r2 <= 1.0


def test_flat_series_does_not_converge():
    t = np.linspace(0, 17, 50)
    inv_v = np.full_like(t, 20.0) + np.random.default_rng(1).normal(0, 0.1, size=t.shape)

    fit = fit_inverse_velocity(t, inv_v)

    assert fit.predicted_failure_t is None
    assert classify_tier(None, in_acceleration=False) == "SAFE"


def test_window_narrows_as_more_data_confirms_the_trend():
    """More trailing observations of the same noisy-but-real trend should
    shrink the standard error of the predicted failure time (a deterministic
    perturbation is used here instead of `rng.normal` so the comparison
    isn't at the mercy of one noisy draw)."""
    tf_true = 25.0

    def se_for(n_points):
        t = np.linspace(24.5, 24.9, n_points)
        perturbation = 0.05 * np.sin(np.arange(n_points) * 2.7)
        fit = fit_inverse_velocity(t, (tf_true - t) + perturbation)
        assert fit.se_failure_t is not None
        return fit.se_failure_t

    assert se_for(120) < se_for(20) < se_for(6)


@pytest.mark.parametrize(
    ("center_min", "in_accel", "expected"),
    [
        (None, False, "SAFE"),
        (300, True, "WATCH"),
        (120, True, "WARN"),
        (30, True, "EVACUATE"),
        (0, True, "EVACUATE"),
    ],
)
def test_classify_tier_thresholds(center_min, in_accel, expected):
    assert classify_tier(center_min, in_accel) == expected


def test_confidence_scales_with_r2():
    t = np.linspace(20, 24.9, 40)
    perfect_fit = fit_inverse_velocity(t, 25.0 - t)
    noisy_fit = fit_inverse_velocity(t, (25.0 - t) + np.random.default_rng(3).normal(0, 2.0, size=t.shape))

    assert confidence_from_fit(perfect_fit) > confidence_from_fit(noisy_fit)
    assert 0.3 <= confidence_from_fit(noisy_fit) <= 0.97
