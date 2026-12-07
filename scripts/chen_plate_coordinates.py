"""WGS84 to the SVG viewBox of each dated Chen administrative plate."""
from math import log, pi, radians, tan


# Recovered from 1,537 CHGIS V6 points in the reviewed raster registration.
# The November 559/562/577 and 588 renderers crop and scale these native pixels.
PLATE_FRAMES = {
    # native origin X/Y, scale, page left/top
    559: (1725, 1740, 2.55, 200, 370),
    562: (1725, 1740, 2.55, 200, 370),
    572: (0, 0, 1, 0, 0),  # Four-polity CHGIS plate
    577: (1725, 1370, 2.25, 200, 370),
    588: (1715.4397205798496, 1846.4, 2.585493000363251, 220, 642.1014870072518),
}


def plate_xy(year, lon, lat):
    x = 110.2730460266847 * lon - 9670.30843537573
    y = -6318.337156031058 * log(tan(pi / 4 + radians(lat) / 2)) + 5650.555365567624
    x0, y0, scale, left, top = PLATE_FRAMES[year]
    return left + (x - x0) * scale, top + (y - y0) * scale
